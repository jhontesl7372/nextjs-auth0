import { runPopup } from '../src/utils';
import { DEFAULT_AUTHORIZE_TIMEOUT_IN_SECONDS } from '../src/constants';
import { expect } from '@jest/globals';

/**
 * This test demonstrates that the `runPopup` helper trusts *any* origin for
 * incoming `postMessage` events.
 * A malicious page (from a different origin) can therefore post a crafted
 * `authorization_response` message that will be treated as coming from the
 * Auth0 popup. The test passes if `runPopup` resolves even when the message
 * originates from an unexpected (attacker-controlled) origin, proving that no
 * origin validation is performed.
 */

describe('Security – runPopup origin validation', () => {
    it('accepts an authorization_response from an arbitrary origin', async () => {
        // Arrange − create a fake popup window object
        const popup: any = {
            closed: false,
            location: { href: '' },
            close: jest.fn()
        };

        // Craft a message coming from a *different* origin (attacker.com)
        const maliciousMessage = {
            origin: 'https://attacker.com',
            data: {
                type: 'authorization_response',
                response: {
                    code: 'FAKE_CODE',
                    state: 'FAKE_STATE'
                }
            }
        } as MessageEvent;

        // Intercept addEventListener so we can immediately dispatch the malicious message
        // to the message handler that runPopup registers.
        window.addEventListener = jest.fn((event, handler: any) => {
            expect(event).toBe('message');
            // Simulate the malicious postMessage arriving from attacker.com
            setTimeout(() => handler(maliciousMessage), 0);
        });

        window.removeEventListener = jest.fn();

        // Act & Assert – runPopup should resolve with the attacker-supplied response,
        // demonstrating that it did **not** check the message origin.
        await expect(
            runPopup({ popup, timeoutInSeconds: DEFAULT_AUTHORIZE_TIMEOUT_IN_SECONDS })
        ).resolves.toStrictEqual(maliciousMessage.data.response);

        expect(popup.close).toHaveBeenCalled();
    });
});