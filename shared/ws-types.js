// WebSocket message types shared between client and server
// Fixed emoji set for reactions - must be validated server-side
export const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥', '👏', '🎉'];
// ============= Error Codes =============
export const ErrorCodes = {
    ROOM_NOT_FOUND: 'ROOM_NOT_FOUND',
    ROOM_FULL: 'ROOM_FULL',
    INVALID_PASSCODE: 'INVALID_PASSCODE',
    NOT_IN_ROOM: 'NOT_IN_ROOM',
    INVALID_MESSAGE: 'INVALID_MESSAGE',
};
// ============= Validation Helpers =============
export function isValidClientMessage(data) {
    if (typeof data !== 'object' || data === null)
        return false;
    const msg = data;
    if (typeof msg.type !== 'string')
        return false;
    switch (msg.type) {
        case 'join':
            return (typeof msg.roomId === 'string' &&
                msg.roomId.length > 0 &&
                typeof msg.displayName === 'string' &&
                msg.displayName.trim().length > 0 &&
                (msg.passcode === undefined ||
                    msg.passcode === null ||
                    typeof msg.passcode === 'string'));
        case 'leave':
        case 'requestState':
            return true;
        case 'action':
            return isValidAction(msg);
        case 'reaction':
            return typeof msg.emoji === 'string' &&
                REACTION_EMOJIS.includes(msg.emoji);
        default:
            return false;
    }
}
function isValidAction(msg) {
    if (typeof msg.action !== 'string')
        return false;
    switch (msg.action) {
        case 'play':
        case 'pause':
            return true;
        case 'seek':
            return typeof msg.time === 'number' && msg.time >= 0;
        case 'setRate':
            return (typeof msg.rate === 'number' &&
                [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].includes(msg.rate));
        case 'setVolume':
            return (typeof msg.volume === 'number' && msg.volume >= 0 && msg.volume <= 100);
        case 'setMute':
            return typeof msg.muted === 'boolean';
        case 'setCaptions':
            return typeof msg.enabled === 'boolean';
        case 'setVideo':
            return typeof msg.videoId === 'string' && msg.videoId.length > 0;
        default:
            return false;
    }
}
