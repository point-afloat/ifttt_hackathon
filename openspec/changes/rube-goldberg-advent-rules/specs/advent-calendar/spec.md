# Spec Delta

## Purpose

Defines the deliberately convoluted advent calendar at the core of the app: a scrambled board of doors with riddle labels, multi-step door states, keys and tokens, door dependencies, and opening a door as the main trigger source.

## ADDED Requirements

### Requirement: Calendar has 24 doors
The system SHALL present a calendar of exactly 24 doors, each with a hidden number 1 through 24, a state, and optional content.

#### Scenario: Fresh calendar
- **WHEN** a user opens the app for the first time
- **THEN** 24 doors are shown, none open and none filled, and each is locked or latched according to the default setup

### Requirement: Scrambled board with riddle labels
The board SHALL place doors in an irregular, seeded-shuffle layout, and each door SHALL show a generated riddle label instead of its number, with a way to reveal the number on demand.

#### Scenario: Riddle label
- **WHEN** the board is shown
- **THEN** each door displays a riddle whose answer is its door number, and no door shows its plain number

#### Scenario: Reveal
- **WHEN** the user uses the "reveal number" control on a door
- **THEN** that door's number is shown and the reveal is counted in the inventory as one spent "hint token"

#### Scenario: Stable layout
- **WHEN** the page is reloaded with the same seed
- **THEN** doors appear at the same positions with the same riddles

### Requirement: Door states
Each door SHALL be in exactly one state: locked, latched, jammed, ajar, open, or rusted-shut.

#### Scenario: Latched door needs a key
- **WHEN** the user tries to open a latched door without the matching key
- **THEN** the door stays latched and a message names the kind of key it needs

#### Scenario: Latched door with key
- **WHEN** the user holds the matching key and opens a latched door
- **THEN** the key is consumed and the door becomes ajar, then open on the next click

#### Scenario: Jammed door needs knocks
- **WHEN** the user knocks on a jammed door the required number of times
- **THEN** the door becomes ajar

#### Scenario: Rusted-shut door
- **WHEN** the user tries to open a rusted-shut door by hand
- **THEN** it does not open, and only a rule action can change its state

#### Scenario: Re-opening an open door
- **WHEN** the user clicks a door that is already open
- **THEN** the state does not change and no trigger event is emitted

### Requirement: Door dependencies
A door MAY declare prerequisites, either "all of" or "in this order", on other doors being open, and SHALL NOT open until they are met.

#### Scenario: Unmet prerequisite
- **GIVEN** door 12 requires doors 3 and 8 to be open
- **WHEN** the user tries to open door 12 with only door 3 open
- **THEN** door 12 stays closed and the message names the missing prerequisite

#### Scenario: Ordered prerequisite
- **GIVEN** door 5 requires doors 2 then 9, in that order
- **WHEN** door 9 is opened before door 2
- **THEN** the order requirement is reported as broken and door 5 stays locked

### Requirement: Keys, tokens and inventory
The system SHALL keep an inventory of keys, coins and "advent points", show it in a panel, and let doors hold items and charge tokens to open.

#### Scenario: Opening costs tokens
- **GIVEN** door 14 costs 3 coins and the user has 2
- **WHEN** the user opens door 14
- **THEN** it does not open and the message states the shortfall

#### Scenario: Finding a key
- **WHEN** a door that contains a key is opened
- **THEN** the key is added to the inventory

### Requirement: Opening a door emits a trigger event
Opening a door SHALL emit a "door opened" event carrying the door number, and each state change, key found and token spent SHALL emit its own event, so rules can react to them.

#### Scenario: Event emitted
- **WHEN** door 7 is opened by the user or by a rule
- **THEN** a "door 7 opened" event is emitted exactly once

### Requirement: Door content types
A door's content SHALL be one of: text, a generated haiku, a coupon code, an emoji bundle, a key, or tokens.

#### Scenario: Filling a door
- **WHEN** a rule action fills door 19 with a haiku
- **THEN** door 19 holds that haiku and shows it when opened

### Requirement: Simulated date is optional
The system SHALL let the user choose between the real date and a simulated date, so any door can be demoed without waiting for its day.

#### Scenario: Demo mode
- **WHEN** simulated date is on and the user picks day 24
- **THEN** date restrictions no longer block any door, though the other restrictions (keys, prerequisites, costs) still apply

### Requirement: Calendar state persists locally
The calendar state (layout seed, door states, contents, inventory) SHALL persist across page reloads on the same browser, and SHALL be resettable by the user.

#### Scenario: Reload
- **WHEN** the user reloads the page after opening door 3
- **THEN** door 3 is still open and the inventory is unchanged

#### Scenario: Reset
- **WHEN** the user triggers a reset and confirms
- **THEN** the board is regenerated with a new seed, all doors return to their default states and empty contents, and the inventory is emptied

### Requirement: Nested sub-calendars (stretch)
A door MAY open onto a smaller sub-calendar with its own doors, nested to a maximum depth of 3, and events from a sub-calendar SHALL carry its path.

#### Scenario: Entering a sub-calendar
- **WHEN** the user opens a door that holds a sub-calendar
- **THEN** the sub-calendar board is shown with a breadcrumb path, and its doors behave as in the top level

### Requirement: Content rarity and expiry (stretch)
Door contents SHALL be able to carry a rarity tier (common, rare, unreasonably rare) and an expiry, after which the content turns into a different item.

#### Scenario: Expiry
- **WHEN** an item's expiry time passes on the simulated clock
- **THEN** it is replaced by its decayed form and a "content expired" event is emitted
