# Spec Delta

## Purpose

Provides the catalogue of silly conditions and actions that rules are built from, together with the mocked world state and mocked integrations they depend on.

## ADDED Requirements

### Requirement: Condition catalogue
The system SHALL offer at least these conditions: moon phase (waxing, waning, full, new), weather in a named city, day-of-week parity, "door N is open", and "an odd or prime number of doors are open".

#### Scenario: Pick a condition
- **WHEN** the user adds a condition to a rule
- **THEN** the available conditions are listed with a short description and any parameters they need

### Requirement: Action catalogue
The system SHALL offer at least these actions: open door N, fill door N with content, generate a haiku, send a webhook, send an email, and play a fanfare.

#### Scenario: Pick an action
- **WHEN** the user adds an action to a rule
- **THEN** the available actions are listed with their parameters

### Requirement: Mechanics conditions and actions
The catalogue SHALL include the conditions "holding a key of kind K", "inventory has at least N of item X" and "door N is in state S", and the actions "unjam door N", "latch door N", "rust door N shut", "grant item", "spend tokens" and, as stretch, "spawn a sub-calendar in door N".

#### Scenario: Unjam by rule
- **GIVEN** a rule "door 2 opened → unjam door 6"
- **WHEN** door 2 is opened
- **THEN** door 6 changes from jammed to ajar

### Requirement: Browser sensor conditions
The catalogue SHALL include conditions on battery level and charging state, online or offline, tab visible or hidden, local hour, dark or light mode, and screen size. A sensor that is unavailable in the browser SHALL evaluate as "unknown" and SHALL NOT fail the run.

#### Scenario: Battery condition
- **GIVEN** a rule with the condition "battery below 20%"
- **WHEN** the battery reads 15%
- **THEN** the condition is true

#### Scenario: Unavailable sensor
- **WHEN** a condition reads a sensor the browser does not provide
- **THEN** the condition evaluates as unknown, the trace says so, and the rest of the chain continues

### Requirement: Sensor overrides
Each browser sensor value SHALL be overridable in the world panel, and conditions SHALL read sensors only through that layer, so runs are reproducible.

#### Scenario: Override a sensor
- **WHEN** the user sets "tab hidden" in the world panel
- **THEN** conditions on tab visibility evaluate as hidden regardless of the real tab

### Requirement: Simulated world state
Moon phase and weather SHALL come from a deterministic simulated source by default, so a demo is reproducible, and the user SHALL be able to override each value manually.

#### Scenario: Override the moon
- **WHEN** the user sets the moon phase to "full" in the world panel
- **THEN** conditions on moon phase evaluate against "full"

### Requirement: Mocked integrations
Webhook and email actions SHALL by default write a message to an in-app outbox and SHALL NOT send anything to the network.

#### Scenario: Mock email
- **WHEN** a "send email" action runs
- **THEN** an entry with recipient, subject and body appears in the outbox and no external request is made

### Requirement: Optional real webhook
The system SHALL send a real HTTP POST for webhook actions only if the user has explicitly enabled real delivery and entered a URL.

#### Scenario: Real delivery off
- **WHEN** a webhook action runs and real delivery is disabled
- **THEN** the payload is logged to the outbox and not sent

### Requirement: Generated content is deterministic and offline
Generated content such as haikus SHALL be produced without a network call, from templates or a seeded generator, and SHALL include the inputs (for example the city or the moon phase) when the rule provides them.

#### Scenario: Haiku about a city
- **WHEN** the action "generate haiku about weather in Lisbon" runs
- **THEN** a three-line haiku is produced that mentions Lisbon or its simulated weather
