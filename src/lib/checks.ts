export function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null;
}

export function isText(value: unknown, maxLength: number): value is string {
	return typeof value === 'string' && value.length <= maxLength;
}

/** Returns null for a text that is no JSON. */
export function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}
