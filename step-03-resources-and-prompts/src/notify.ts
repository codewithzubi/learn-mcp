import type { ServerNotifier } from "@modelcontextprotocol/server";

// The handler in index.ts owns the notifier, but the tools that change notes need to call it.
// Importing index.ts from a tool would make a circular import, so index.ts hands the notifier
// to this small module once, when the Worker starts. It holds configuration, not request data,
// so sharing it across requests is safe (book lesson 17.4).
let notifier: ServerNotifier | undefined;

export function setNotifier(next: ServerNotifier): void {
	notifier = next;
}

// Tell clients that the list of note:// resources has changed, so they can ask for it again.
// It only reaches clients holding a subscriptions/listen stream open on this same copy of the
// Worker; others see the change the next time they call resources/list.
export function notesListChanged(): void {
	notifier?.resourcesChanged();
}
