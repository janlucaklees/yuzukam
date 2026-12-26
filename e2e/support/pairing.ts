import { expect, type Locator, type Page } from '@playwright/test';
import decodeQR from 'qr/decode.js';

import { openSettings } from './devices';

/** Shows a code for another device in the settings, and settles with it. */
export async function inviteFromSettings(page: Page): Promise<string> {
	await openSettings(page);
	await page.getByTestId('family-add').click();
	return codeOn(page);
}

export async function codeOn(page: Page): Promise<string> {
	const code = page.getByTestId('pairing-code');
	await expect(code).toHaveText(/^[0-9A-Z]{4}(-[0-9A-Z]{4}){2}$/);
	return (await code.textContent())!;
}

/** Reads the QR code the way the camera of a phone does: from the pattern it sees. */
export async function scan(qrCode: Locator): Promise<string> {
	const size = 400;
	const data = await qrCode.evaluate((svg, size) => {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = size;
		const context = canvas.getContext('2d')!;
		context.fillStyle = 'white';
		context.fillRect(0, 0, size, size);

		const scale = size / (svg as SVGSVGElement).viewBox.baseVal.width;
		context.scale(scale, scale);
		context.fillStyle = 'black';
		context.fill(new Path2D(svg.querySelector('path')!.getAttribute('d')!));

		return Array.from(context.getImageData(0, 0, size, size).data);
	}, size);

	return decodeQR({ width: size, height: size, data: new Uint8Array(data) });
}
