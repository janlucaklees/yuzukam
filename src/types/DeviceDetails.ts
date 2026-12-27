/** Longer names are cut off. */
const MAX_NAME_LENGTH = 200;

/** What a device tells about itself. It goes to the other device directly, never over the server. */
type DeviceDetails = {
	name: string;
	batteryStatus?: {
		isCharging: boolean;
		level: number;
	};
};

export { MAX_NAME_LENGTH, type DeviceDetails };
