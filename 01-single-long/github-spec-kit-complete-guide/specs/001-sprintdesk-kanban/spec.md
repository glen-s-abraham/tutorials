# Feature Specification: SprintDesk Local Kanban Board
Feature ID: 001-sprintdesk-kanban | Status: Clarified

## Problem Statement (WHY)
Small engineering teams lose track of sprint tasks across chat threads.
SprintDesk provides a focused, zero-friction Kanban board for daily work.

## User Stories & Acceptance Criteria (WHAT)
- US1 (Create Task): Given the board is open, when a user enters a valid
  title and priority, the task appears in the To Do column immediately.
- US2 (Move Task): Given a task exists, when a user advances its status,
  it moves cleanly across To Do -> In Progress -> Done with live counts.
- US3 (Persist State): Given tasks were created or moved, when the user
  reloads the page, all tasks remain in their exact saved columns.

## Clarifications (Resolved via /speckit-clarify)
- Q1: What happens if a user submits a blank or >120-char task title?
  A1: Reject the request with inline feedback; never create empty cards.
- Q2: Should tasks default to Medium priority if none is selected?
  A2: Yes — allowed priorities are High, Medium (default), and Low.
