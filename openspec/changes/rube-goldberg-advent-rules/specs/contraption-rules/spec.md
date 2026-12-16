# Spec Delta

## Purpose

Defines how users create rules of the form WHEN trigger, IF conditions, THEN actions, and how the engine evaluates and chains them safely.

## ADDED Requirements

### Requirement: Rule structure
A rule SHALL consist of one trigger, zero or more conditions, and one or more actions, plus a name and an enabled flag.

#### Scenario: Create a rule
- **WHEN** the user picks trigger "door 7 opened", condition "moon is waxing", and action "fill door 19 with a haiku"
- **THEN** the rule is saved and shown in the rule list as enabled

#### Scenario: Incomplete rule
- **WHEN** the user tries to save a rule with no trigger or no action
- **THEN** the rule is rejected with a message naming the missing part

### Requirement: Rule evaluation
When an event matches a rule's trigger, the engine SHALL evaluate all conditions, and run the actions in order only if every condition is true.

#### Scenario: Conditions pass
- **WHEN** "door 7 opened" fires and all conditions are true
- **THEN** the actions run in the order listed

#### Scenario: A condition fails
- **WHEN** "door 7 opened" fires and any condition is false
- **THEN** no action runs and the trace records which condition failed

### Requirement: Rule chaining
Events produced by actions (such as opening or filling a door) SHALL be evaluated against all rules, so one rule can start another.

#### Scenario: Two-step chain
- **GIVEN** rule A: door 1 opened → open door 2, and rule B: door 2 opened → fill door 3
- **WHEN** the user opens door 1
- **THEN** door 2 opens and door 3 is filled

### Requirement: Cycle and depth protection
The engine SHALL stop a chain that revisits the same rule for the same event source, or that exceeds a maximum depth of 50 steps, and SHALL report the reason.

#### Scenario: Infinite loop
- **GIVEN** rule A: door 1 filled → open door 2, and rule B: door 2 opened → fill door 1
- **WHEN** the chain runs
- **THEN** the engine halts at the repeated rule and reports a cycle, and the app stays responsive

### Requirement: Rules can trigger on calendar mechanics
The engine SHALL support triggers for: door opened, door state changed, key found, token spent, and (for the stretch features) sub-calendar entered and content expired.

#### Scenario: Key trigger
- **GIVEN** a rule "key found → fill door 4 with 2 coins"
- **WHEN** the user picks up a key from door 9
- **THEN** door 4 is filled with 2 coins

### Requirement: Cycle protection covers all levels
Cycle detection and the depth cap SHALL apply across the whole board, including sub-calendars, with the nested path part of the event identity.

#### Scenario: Cross-level loop
- **GIVEN** a rule in the top calendar and a rule in a sub-calendar that trigger each other
- **WHEN** the chain runs
- **THEN** it halts as a cycle and the report names both levels

### Requirement: Rule management
The user SHALL be able to edit, disable, enable, duplicate and delete rules, and rules SHALL persist across reloads on the same browser.

#### Scenario: Disabled rule
- **WHEN** a rule is disabled and its trigger fires
- **THEN** the rule does not run

### Requirement: Every run produces a trace
Each top-level event SHALL produce a trace that lists, in order, the rules considered, the conditions evaluated with their results, and the actions performed.

#### Scenario: Trace after a run
- **WHEN** a chain of three rules runs
- **THEN** the trace shows all three rules in order with their condition results and actions
