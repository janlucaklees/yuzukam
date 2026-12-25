type ClientType = 'camera' | 'monitor';

/** The server refuses metadata with a longer name. */
const MAX_NAME_LENGTH = 200;

type ClientMetadata = {
	uuid: string;
	type: ClientType;
	name: string;
	batteryStatus?: {
		isCharging: boolean;
		level: number;
	};
};

export { MAX_NAME_LENGTH, type ClientMetadata, type ClientType };
