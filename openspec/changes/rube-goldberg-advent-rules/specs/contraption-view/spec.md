# Spec Delta

## Purpose

Visualises the rules and doors as a connected contraption and animates a running chain, so the absurd complexity is something users can see.

## ADDED Requirements

### Requirement: Contraption diagram
The system SHALL show a diagram where each door and each rule is a node, with edges from a rule's trigger door to the rule and from the rule to each door it affects.

#### Scenario: Diagram reflects rules
- **WHEN** a rule "door 7 opened → fill door 19" exists
- **THEN** the diagram shows door 7, the rule, and door 19 connected in that order

### Requirement: Dependencies and nesting in the diagram
The diagram SHALL show door prerequisites as a distinct edge type, and, once sub-calendars exist, show each sub-calendar as a collapsible group.

#### Scenario: Prerequisite edge
- **GIVEN** door 12 requires doors 3 and 8
- **WHEN** the diagram is shown
- **THEN** edges labelled "requires" run from doors 3 and 8 to door 12

### Requirement: Animated run
When a chain runs, the system SHALL highlight the nodes and edges in the order they fire, at a speed the user can adjust or skip.

#### Scenario: Watching a chain
- **WHEN** the user opens door 1 and a three-rule chain fires
- **THEN** each step is highlighted in turn and the final door states update at the end

#### Scenario: Skip animation
- **WHEN** the user turns the animation off
- **THEN** the chain runs instantly and only the final result and the trace are shown

### Requirement: Failure display
If a run halts due to a cycle or the depth limit, the view SHALL show a distinct failure state that names the rule where it stopped and the reason.

#### Scenario: Cycle shown
- **WHEN** a run is halted by cycle protection
- **THEN** the offending rule is marked in the diagram and a message explains the loop

### Requirement: Trace panel
The system SHALL show the trace of the latest run in a readable list, and let the user clear it.

#### Scenario: Reading the trace
- **WHEN** a run finishes
- **THEN** the trace panel lists each step with its result
