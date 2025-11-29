import { errorHandler } from '../../src/utils/errorHandler.js';
describe('errorHandler middleware', () => {
    it('returns 500 with message', () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => { });
        const status = jest.fn().mockReturnThis();
        const json = jest.fn();
        const res = { status, json };
        errorHandler(new Error('boom'), {}, res, jest.fn());
        expect(status).toHaveBeenCalledWith(500);
        expect(json).toHaveBeenCalledWith({ message: 'Internal server error' });
        consoleSpy.mockRestore();
    });
});
