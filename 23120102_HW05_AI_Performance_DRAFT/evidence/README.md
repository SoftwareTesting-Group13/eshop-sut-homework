# Runtime evidence

These are the original screenshots supplied by the student while each JMeter scenario was running. The student confirmed that backend PID `24072` is the EShop server process.

| Scenario | Screenshot | Backend PID 24072 memory shown | CPU shown |
|---|---|---:|---:|
| Load | `Load_resources_20261201.png` | 7,076 KB | 0% at capture |
| Stress | `Stress_resources_20261201.png` | 8,196 KB | 0% at capture |
| Spike | `Spike_resources_20261201.png` | 9,076 KB | 0% at capture |

These are instantaneous Task Manager readings, not average or peak measurements. DxDiag report and System tab screenshot are included as `hardware_info.txt` and `hardware_system_tab_20261201.png`. Add a sustained resource-monitor capture/measurement for the endurance run before claiming CPU/RAM averages, peaks, or a maximum stable threshold.

