#!/usr/bin/env python3
"""Generate the three HW05 JMeter plans (Load / Stress / Spike) from ONE
shared end-to-end workflow definition.

Rationale: the assignment requires all three plans to exercise the SAME
workflow. Generating from a single WORKFLOW list makes that provable and
reviewable (see human-review notes in the main report).

Usage: ./make-plans.py [--date YYYYMMDD] [--sid STUDENT_ID]
Output: plans/{SID}_{Load,Stress,Spike}_{DATE}.jmx
CSV paths are overridable at runtime: -JusersCsv=... -JproductsCsv=... -JcheckoutCsv=...
Load knobs are overridable too: -Jthreads=.. -JrampUp=.. -Jduration=..
"""
import argparse
import xml.etree.ElementTree as ET
from xml.dom import minidom

SID_DEFAULT = "23120223"
DATE_DEFAULT = "20261201"

WORKFLOW = [
    dict(name="01 Login (auth-heavy)", method="POST", path="/api/login",
         body='{"email":"${email}","password":"${password}"}',
         extract_token=True, asserts=["200", "token"]),
    dict(name="02 Search products (read-heavy)", method="GET",
         path="/api/products?search=${search_term}",
         asserts=["200"]),
    dict(name="03 Product detail (read-heavy)", method="GET",
         path="/api/products/${product_id}", asserts=["200"]),
    dict(name="04 Add to cart (transactional)", method="POST", path="/api/cart",
         body=('{"id":${item_id},"name":"${item_name}",'
               '"price":${item_price},"quantity":${quantity}}'),
         asserts=["200"]),
    dict(name="05 Checkout (transactional)", method="POST", path="/api/checkout",
         body=('{"total_amount":${total_amount},'
               '"shipping_address":"${shipping_address}"}'),
         asserts=["200", "orderId"]),
    dict(name="06 My orders (transactional)", method="GET",
         path="/api/orders/my-orders", asserts=["200"]),
]

SCENARIOS = {
    # threads, rampUp(s), duration(s), thinkMin(ms), thinkRange(ms), listener
    "Load":   dict(threads=30,  ramp=60,  duration=600, think_base=1500,
                   think_range=2000.0, listener="SummaryReport"),
    "Stress": dict(threads=150, ramp=300, duration=900, think_base=1000,
                   think_range=2000.0, listener="AggregateReport"),
    # Single-step spike with stock ThreadGroup (no plugins, reproducible).
    "Spike":  dict(threads=200, ramp=10,  duration=300, think_base=500,
                   think_range=1500.0, listener="ViewResultsTree"),
}

LISTENERS = {
    # (gui class, error_logging only?)
    "SummaryReport":   ("SummaryReport", "false"),
    "AggregateReport": ("StatVisualizer", "false"),
    "ViewResultsTree": ("ViewResultsTree", "true"),  # errors only
}

SAVE_CONFIG = """<objProp><name>saveConfig</name><value class="SampleSaveConfiguration">
<boolProp name="fieldNames">true</boolProp><boolProp name="time">true</boolProp>
<boolProp name="latency">true</boolProp><boolProp name="timestamp">true</boolProp>
<boolProp name="success">true</boolProp><boolProp name="label">true</boolProp>
<boolProp name="code">true</boolProp><boolProp name="message">true</boolProp>
<boolProp name="threadName">true</boolProp><boolProp name="dataType">true</boolProp>
<boolProp name="encoding">false</boolProp><boolProp name="assertions">true</boolProp>
<boolProp name="subresults">false</boolProp><boolProp name="responseData">false</boolProp>
<boolProp name="samplerData">false</boolProp><boolProp name="xml">false</boolProp>
<boolProp name="threadCounts">true</boolProp><boolProp name="idleTime">true</boolProp>
<boolProp name="connectTime">true</boolProp><boolProp name="url">true</boolProp>
<boolProp name="bytes">true</boolProp><boolProp name="sentBytes">true</boolProp>
</value></objProp>"""


def el(tag, text=None, **attrs):
    e = ET.Element(tag, attrs)
    if text is not None:
        e.text = text
    return e


def response_assertion(field, pattern):
    ra = el("ResponseAssertion", testname=f"Assert {pattern}",
            guiclass="AssertionGui", testclass="ResponseAssertion",
            enabled="true")
    cp = el("collectionProp", name="Asserion.test_strings")
    sp = el("stringProp", pattern, name="999999")
    cp.append(sp)
    ra.append(cp)
    ra.append(el("stringProp", "", name="Assertion.custom_message"))
    ra.append(el("stringProp", field, name="Assertion.test_field"))
    b = el("boolProp", "false", name="Assertion.assume_success")
    ra.append(b)
    ra.append(el("intProp", "2", name="Assertion.test_type"))  # Contains
    return ra


def sampler(step):
    s = el("HTTPSamplerProxy", testname=step["name"],
           guiclass="HttpTestSampleGui", testclass="HTTPSamplerProxy",
           enabled="true")
    if step["method"] == "POST":
        s.append(el("boolProp", "true", name="HTTPSampler.postBodyRaw"))
        args = el("elementProp", name="HTTPsampler.Arguments",
                  elementType="Arguments")
        coll = el("collectionProp", name="Arguments.arguments")
        ep = el("elementProp", name="", elementType="HTTPArgument")
        ep.append(el("boolProp", "false", name="HTTPArgument.always_encode"))
        ep.append(el("stringProp", step["body"], name="Argument.value"))
        ep.append(el("stringProp", "=", name="Argument.metadata"))
        coll.append(ep)
        args.append(coll)
        s.append(args)
    s.append(el("stringProp", "${BASE_HOST}", name="HTTPSampler.domain"))
    s.append(el("stringProp", "${BASE_PORT}", name="HTTPSampler.port"))
    s.append(el("stringProp", "http", name="HTTPSampler.protocol"))
    s.append(el("stringProp", step["path"], name="HTTPSampler.path"))
    s.append(el("stringProp", step["method"], name="HTTPSampler.method"))
    s.append(el("boolProp", "true", name="HTTPSampler.follow_redirects"))
    s.append(el("boolProp", "false", name="HTTPSampler.use_keepalive"))
    ht = el("hashTree")
    if step.get("extract_token"):
        jp = el("JSONPostProcessor", testname="Extract token",
                guiclass="JSONPostProcessorGui",
                testclass="JSONPostProcessor", enabled="true")
        jp.append(el("stringProp", "authToken",
                     name="JSONPostProcessor.referenceNames"))
        jp.append(el("stringProp", "$.token",
                     name="JSONPostProcessor.jsonPathExprs"))
        jp.append(el("stringProp", "1",
                     name="JSONPostProcessor.match_numbers"))
        jp.append(el("stringProp", "NO_TOKEN",
                     name="JSONPostProcessor.defaultValues"))
        ht.append(jp)
        ht.append(el("hashTree"))
    for pat in step["asserts"]:
        if pat == "200":
            ht.append(response_assertion("Assertion.response_code", "200"))
        else:
            ht.append(response_assertion("Assertion.response_data",
                                         f'"{pat}"'))
        ht.append(el("hashTree"))
    dur = el("DurationAssertion", testname="Timeout 5s",
             guiclass="DurationAssertionGui", testclass="DurationAssertion",
             enabled="true")
    dur.append(el("stringProp", "5000", name="DurationAssertion.duration"))
    ht.append(dur)
    ht.append(el("hashTree"))
    return s, ht


def build_plan(sid, scenario, date, params):
    root = el("jmeterTestPlan", version="1.2", properties="5.0",
              jmeter="5.6.3")
    tp = el("TestPlan", testname=f"HW05 {scenario} - EShop E2E",
            guiclass="TestPlanGui", testclass="TestPlan", enabled="true")
    tp.append(el("boolProp", "false", name="TestPlan.functional_mode"))
    tp.append(el("boolProp", "true",
                 name="TestPlan.serialize_threadgroups"))
    args = el("elementProp", name="TestPlan.user_defined_variables",
              elementType="Arguments", guiclass="ArgumentsPanel",
              testclass="Arguments", enabled="true")
    coll = el("collectionProp", name="Arguments.arguments")
    for k, v in [("BASE_HOST", "localhost"), ("BASE_PORT", "3000")]:
        ep = el("elementProp", name=k, elementType="Argument")
        ep.append(el("stringProp", k, name="Argument.name"))
        ep.append(el("stringProp", v, name="Argument.value"))
        ep.append(el("stringProp", "=", name="Argument.metadata"))
        coll.append(ep)
    args.append(coll)
    tp.append(args)
    root.append(tp)
    top = el("hashTree")
    root.append(top)
    top.append(tp)  # placeholder replaced below
    top.remove(tp)

    for fname, default, varnames in [
            ("usersCsv", "../data/users.csv", "email,password"),
            ("productsCsv", "../data/products.csv",
             "product_id,search_term"),
            ("checkoutCsv", "../data/checkout.csv",
             "item_id,item_name,item_price,quantity,total_amount,"
             "shipping_address")]:
        csv = el("CSVDataSet", testname=f"CSV {fname}",
                 guiclass="TestBeanGUI", testclass="CSVDataSet",
                 enabled="true")
        csv.append(el("stringProp", ",", name="delimiter"))
        csv.append(el("stringProp", "UTF-8", name="fileEncoding"))
        csv.append(el("stringProp", "${__P(" + fname + "," + default + ")}",
                      name="filename"))
        csv.append(el("boolProp", "true", name="ignoreFirstLine"))
        csv.append(el("boolProp", "true", name="quotedData"))
        csv.append(el("boolProp", "true", name="recycle"))
        csv.append(el("stringProp", "shareMode.all", name="shareMode"))
        csv.append(el("boolProp", "false", name="stopThread"))
        csv.append(el("stringProp", varnames, name="variableNames"))
        top.append(csv)
        top.append(el("hashTree"))

    tg = el("ThreadGroup", testname=f"E2E Users ({scenario})",
            guiclass="ThreadGroupGui", testclass="ThreadGroup",
            enabled="true")
    tg.append(el("stringProp", "continue",
                 name="ThreadGroup.on_sample_error"))
    loop = el("elementProp", name="ThreadGroup.main_controller",
              elementType="LoopController", guiclass="LoopControlPanel",
              testclass="LoopController", testname="Loop Controller",
              enabled="true")
    loop.append(el("boolProp", "false",
                   name="LoopController.continue_forever"))
    loop.append(el("stringProp", "-1", name="LoopController.loops"))
    tg.append(loop)
    tg.append(el("stringProp", "${__P(threads,%d)}" % params["threads"],
                 name="ThreadGroup.num_threads"))
    tg.append(el("stringProp", "${__P(rampUp,%d)}" % params["ramp"],
                 name="ThreadGroup.ramp_time"))
    tg.append(el("boolProp", "true", name="ThreadGroup.scheduler"))
    tg.append(el("stringProp", "${__P(duration,%d)}" % params["duration"],
                 name="ThreadGroup.duration"))
    tg.append(el("stringProp", "0", name="ThreadGroup.delay"))
    top.append(tg)
    tht = el("hashTree")
    top.append(tht)

    hm = el("HeaderManager", testname="JSON + Bearer",
            guiclass="HeaderPanel", testclass="HeaderManager",
            enabled="true")
    headers = el("collectionProp", name="HeaderManager.headers")
    for hname, hval in [("Content-Type", "application/json"),
                        ("Authorization", "Bearer ${authToken}")]:
        hp = el("elementProp", name="", elementType="Header")
        hp.append(el("stringProp", hname, name="Header.name"))
        hp.append(el("stringProp", hval, name="Header.value"))
        headers.append(hp)
    hm.append(headers)
    tht.append(hm)
    tht.append(el("hashTree"))

    timer = el("UniformRandomTimer",
               testname=("Think time "
                         f"{params['think_base']}-"
                         f"{params['think_base'] + int(params['think_range'])}ms"),
               guiclass="UniformRandomTimerGui",
               testclass="UniformRandomTimer", enabled="true")
    timer.append(el("stringProp", str(params["think_base"]),
                    name="ConstantTimer.delay"))
    timer.append(el("stringProp", str(params["think_range"]),
                    name="RandomTimer.range"))
    tht.append(timer)
    tht.append(el("hashTree"))

    for step in WORKFLOW:
        s, sht = sampler(step)
        tht.append(s)
        tht.append(sht)

    gui, err_only = LISTENERS[params["listener"]]
    rc = ET.fromstring(
        f'<ResultCollector guiclass="{gui}" testclass="ResultCollector" '
        f'testname="{params["listener"]}" enabled="true">'
        f'<boolProp name="ResultCollector.error_logging">{err_only}'
        f"</boolProp>{SAVE_CONFIG}</ResultCollector>")
    tht.append(rc)
    tht.append(el("hashTree"))
    return root


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", default=DATE_DEFAULT)
    ap.add_argument("--sid", default=SID_DEFAULT)
    ap.add_argument("--outdir", default="plans")
    a = ap.parse_args()
    import os
    os.makedirs(a.outdir, exist_ok=True)
    for scen, params in SCENARIOS.items():
        root = build_plan(a.sid, scen, a.date, params)
        xml = minidom.parseString(
            ET.tostring(root, encoding="unicode")).toprettyxml(
                indent="  ", encoding="UTF-8")
        # minidom adds extra blank lines; collapse them
        text = b"\n".join(
            ln for ln in xml.split(b"\n") if ln.strip()).decode("utf-8")
        path = (f"{a.outdir}/{a.sid}_{scen}_{a.date}.jmx")
        with open(path, "w", encoding="utf-8") as f:
            f.write(text + "\n")
        print(f"wrote {path}")


if __name__ == "__main__":
    main()
