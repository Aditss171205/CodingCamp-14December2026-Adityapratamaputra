# Requirements Document

## Introduction

This specification defines a client-side "Todo List Life Dashboard" website: a single-page personal start page that combines a clock and greeting, a Pomodoro-style focus timer, a task list, and quick links to favorite websites. The Dashboard is built with plain HTML, CSS, and vanilla JavaScript, requires no backend server, and persists all user data in the browser Local Storage API. It must run in modern browsers (Chrome, Firefox, Edge, Safari) as a standalone web page or as a browser extension page, load quickly, and respond to interactions without noticeable lag.

## Glossary

- **Dashboard**: The single-page web application specified by this document.
- **Local Storage**: The browser `localStorage` Web API used for client-side persistence.
- **Task**: A user-entered to-do item consisting of text, a done state, a creation timestamp, and a unique identifier.
- **Quick Link**: A user-saved shortcut consisting of a display name and a URL that opens a favorite website.
- **Focus Timer**: The countdown timer component that runs a single focus session of a configurable number of minutes, defaulting to 25.
- **Theme**: The visual appearance mode of the Dashboard, either light or dark.
- **Duplicate Task**: A task whose text, ignoring leading/trailing whitespace and letter case, equals the text of an existing task.
- **Greeting**: The time-of-day salutation shown next to the user's name (for example "Good morning").

## Requirements

### Requirement 1: Clock and Greeting

The Dashboard shall present a live clock and date header with a personalized, time-of-day greeting.

**User Story:** As a user, I want to see the current time, date, and a personalized greeting so that the Dashboard feels like my own start page.

#### Acceptance Criteria

1.1. THE Dashboard SHALL display the current time in HH:MM:SS format (zero-padded two-digit hour, minute, and second), updated at least once per second.

1.2. THE Dashboard SHALL display the current date formatted for the user's locale.

1.3. WHEN the time of day changes between night, morning, afternoon, and evening ranges, THE Dashboard SHALL change the Greeting text accordingly.

1.4. WHILE a custom name is saved in Local Storage, THE Dashboard SHALL address the user by that name in the Greeting line.

1.5. WHEN the user edits the custom name and confirms the change, THE Dashboard SHALL save the new name to Local Storage and display it immediately.

1.6. IF no custom name is saved, THEN THE Dashboard SHALL use a neutral default name in the Greeting line.

### Requirement 2: Focus Timer

The Dashboard shall provide a Pomodoro-style Focus Timer with start, stop, and reset controls and a configurable duration.

**User Story:** As a user, I want a configurable focus timer with start, stop, and reset controls so that I can run focused work sessions.

#### Acceptance Criteria

2.1. THE Dashboard SHALL initialize the Focus Timer with a duration of 25 minutes.

2.2. WHEN the user starts the Focus Timer, THE Dashboard SHALL count down from the current remaining time and update the visible remaining time during the countdown.

2.3. WHEN the user stops the Focus Timer, THE Dashboard SHALL pause the countdown and keep the remaining time available for resuming.

2.4. WHEN the user resets the Focus Timer, THE Dashboard SHALL stop the countdown and restore the remaining time to the configured duration.

2.5. WHEN the user changes the configured duration while the Focus Timer is not running, THE Dashboard SHALL apply the new duration and persist it to Local Storage.

2.6. WHEN the Focus Timer reaches zero, THE Dashboard SHALL stop the countdown and signal completion to the user.

### Requirement 3: Task Management

The Dashboard shall provide a task list supporting add, edit, done, delete, persist, and sort operations.

**User Story:** As a user, I want to add, edit, complete, delete, sort, and persist tasks so that I can track what I need to do.

#### Acceptance Criteria

3.1. WHEN the user submits new task text, THE Dashboard SHALL add a Task with that text, an undone state, and a creation timestamp to the task list.

3.2. IF the submitted task text is a Duplicate Task, THEN THE Dashboard SHALL reject the addition and inform the user without erasing existing tasks.

3.3. WHEN the user edits the text of an existing Task and confirms the change, THE Dashboard SHALL update that Task in place without altering its done state or creation timestamp.

3.4. IF a confirmed edit would produce a Duplicate Task, THEN THE Dashboard SHALL reject the edit and restore the Task's previous text.

3.5. WHEN the user toggles a Task's done state, THE Dashboard SHALL mark that Task as done or undone and visually distinguish done tasks from pending tasks.

3.6. WHEN the user deletes a Task, THE Dashboard SHALL remove that Task from the task list and from persistence.

3.7. THE Dashboard SHALL save the full task list to Local Storage after every add, edit, done-state change, delete, and sort change.

3.8. WHEN the page is reloaded, THE Dashboard SHALL restore the task list, including each Task's text, done state, and creation timestamp, from Local Storage.

3.9. WHEN the user changes the sort order, THE Dashboard SHALL reorder the visible task list by newest first, oldest first, alphabetical order, or pending-first order, and persist the chosen sort order to Local Storage.

3.10. THE Dashboard SHALL display a summary of pending and total task counts.

### Requirement 4: Quick Links

The Dashboard shall provide quick-link shortcuts to favorite websites, persisted in Local Storage.

**User Story:** As a user, I want saved shortcut buttons for my favorite websites so that I can reach them with one click.

#### Acceptance Criteria

4.1. WHEN the user submits a Quick Link name and URL, THE Dashboard SHALL add a Quick Link control that opens the website in a new browser tab.

4.2. WHEN the submitted URL lacks a protocol prefix, THE Dashboard SHALL normalize it to an equivalent HTTPS URL before saving.

4.3. IF the submitted URL is not a valid HTTP or HTTPS URL, THEN THE Dashboard SHALL reject the Quick Link addition and inform the user.

4.4. IF the submitted URL duplicates the URL of an existing Quick Link, THEN THE Dashboard SHALL reject the addition and inform the user.

4.5. WHEN the user removes a Quick Link, THE Dashboard SHALL delete it from the list and from persistence.

4.6. WHEN the page is reloaded, THE Dashboard SHALL restore the Quick Link list from Local Storage.

4.7. IF no Quick Links are saved, THEN THE Dashboard SHALL indicate that no links exist yet.

### Requirement 5: Theme

The Dashboard shall support light and dark visual themes with persistence.

**User Story:** As a user, I want to switch between light and dark themes so that the Dashboard stays comfortable in any lighting.

#### Acceptance Criteria

5.1. THE Dashboard SHALL provide a control for switching between light and dark themes.

5.2. WHEN the user switches the Theme, THE Dashboard SHALL apply the new Theme immediately and persist it to Local Storage.

5.3. WHILE no saved Theme preference exists, THE Dashboard SHALL follow the browser's preferred color scheme.

### Requirement 6: Data Persistence and Resilience

The Dashboard shall store all user data client-side and keep the interface usable when Local Storage is unavailable.

**User Story:** As a user, I want my data saved locally and restored on reload so that my setup survives between visits without any server.

#### Acceptance Criteria

6.1. THE Dashboard SHALL store tasks, Quick Links, the custom name, the Theme, the Focus Timer duration, and the task sort order under distinct Local Storage keys.

6.2. IF Local Storage reads or writes fail, THEN THE Dashboard SHALL keep functioning in the current session without crashing.

6.3. THE Dashboard SHALL store all data client-side only, with no backend server.

### Requirement 7: Technology and Structure Constraints

The Dashboard shall be implemented with vanilla web technologies in a fixed file structure.

**User Story:** As a developer, I want a vanilla HTML/CSS/JavaScript implementation with one CSS and one JavaScript file so that the project stays simple, fast, and easy to maintain.

#### Acceptance Criteria

7.1. THE Dashboard SHALL use HTML for structure, CSS for styling, and vanilla JavaScript without any UI framework.

7.2. THE Dashboard SHALL contain exactly one CSS file inside the `css/` directory and exactly one JavaScript file inside the `js/` directory.

7.3. THE Dashboard SHALL render and function without a build step, bundler, or test setup.

7.4. THE Dashboard SHALL function as a standalone web page opened directly in Chrome, Firefox, Edge, and Safari.

### Requirement 8: Performance and Visual Design

The Dashboard shall load fast, respond immediately to interactions, and present a clean, readable interface.

**User Story:** As a user, I want a fast, clean, responsive interface so that the Dashboard is pleasant to use on any screen size.

#### Acceptance Criteria

8.1. THE Dashboard SHALL render its initial interface from static markup and assets without blocking on network requests beyond the local stylesheet and script.

8.2. WHEN the user adds, edits, deletes, or re-sorts data, THE Dashboard SHALL update the interface directly without a page reload or noticeable delay.

8.3. THE Dashboard SHALL use clear visual hierarchy and readable typography across all components.

8.4. WHILE the viewport is narrow, THE Dashboard SHALL reflow its layout into a single-column arrangement that remains usable.

8.5. THE Dashboard SHALL style all cards, controls, inputs, and states from a shared set of design tokens covering color, spacing, radii, shadows, and a typography scale, so that every component remains visually consistent in both themes.

8.6. THE Dashboard SHALL apply polished visual refinements, including an accented header treatment, interactive hover and transition feedback, styled focus states, and designed empty and feedback states, without degrading readability or load time.
