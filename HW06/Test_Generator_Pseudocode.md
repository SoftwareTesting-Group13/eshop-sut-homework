# AI-driven API test generator

## Self-drawn diagram

**Student: insert your own diagram here as PNG or another accepted format.** The assignment explicitly requires the diagram to be designed by the student and not generated directly by AI.

## Pseudocode

```text
function generateApiTests(apiSpecification, selectedEndpoint):
    endpoint = parseEndpoint(apiSpecification, selectedEndpoint)
    requirements = linkFunctionalAndSecurityRequirements(endpoint)
    parameters = enumeratePathQueryHeaderAndBodyParameters(endpoint)

    partitions = []
    for parameter in parameters:
        partitions += deriveValidInvalidBoundaryAndTypePartitions(parameter)

    stateCases = deriveApplicableStateTransitions(requirements, endpoint)
    securityCases = mapApplicableSecurityRequirements(requirements, endpoint)
    schemaCases = deriveResponseShapeChecks(endpoint.documentedResponse)

    candidates = combineAndPrioritize(
        endpoint, partitions, stateCases, securityCases, schemaCases
    )
    candidates = removeDuplicates(candidates)

    for candidate in candidates:
        candidate.expected = useOnlySpecifiedOrExplicitlyObservedOracle(candidate)
        if candidate.expected is unknown:
            candidate.status = "NEEDS_HUMAN_ORACLE"
        candidate.requirementTrace = attachRequirementReferences(candidate)

    return candidates, coverageMatrix(candidates, requirements, parameters)
```

## Human review gate

Before execution, the student must classify generated cases VALID / INVALID / INCOMPLETE, correct invalid/incomplete cases, and author at least five new cases per API. The generator must not invent an expected result where the contract is silent.
