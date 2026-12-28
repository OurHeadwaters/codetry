---
tier: formal
source: CK-12 / OpenStax Physics (CC BY)
---

# Feedback Loops

**Formal definition:** A feedback loop exists when the output of a process is fed back as an input, influencing future outputs. Feedback loops are fundamental to control systems, biology, ecology, and engineering.

**Types:**
- *Negative (balancing) feedback:* the output opposes the change in input, driving the system toward a set point. Stabilising.
- *Positive (reinforcing) feedback:* the output amplifies the change in input, driving the system further from its starting state. Destabilising.

**Key equations (control systems context):**
```
G_closed = G_open / (1 + G_open · H)
where G_open = open-loop gain, H = feedback fraction
```

**Plain-language explanation:** A thermostat uses negative feedback: when a room gets too warm, the heater turns off (output opposes the deviation). A microphone placed too close to its speaker uses positive feedback: the speaker output re-enters the microphone, amplifying the signal until saturation (a squeal). Most biological systems use negative feedback for homeostasis (body temperature, blood glucose).

**Conservation/invariant note:** Positive feedback does not create energy — the amplified signal energy comes from the power supply (or stored reserves). The loop geometry determines how energy is directed, not how much exists.

**Common misconceptions:** "Positive feedback is good; negative feedback is bad." In most regulatory systems, negative feedback produces stability; positive feedback produces rapid change, which may be destructive or — in controlled bursts — useful (nerve action potentials, gene expression switches).
