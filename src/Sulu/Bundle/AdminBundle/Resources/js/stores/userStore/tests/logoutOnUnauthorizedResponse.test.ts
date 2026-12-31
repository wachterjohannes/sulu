import logoutOnUnauthorizedResponse from '../logoutOnUnauthorizedResponse';
import userStore from '../userStore';

jest.mock('../userStore', () => ({
    setLoggedIn: jest.fn(),
}));

test('Call setLoggedIn in userStore to false when response has status 401', () => {
    const response = {status: 401} as Response;

    logoutOnUnauthorizedResponse(response);

    expect(userStore.setLoggedIn).toHaveBeenCalledWith(false);
});

test('Do not call setLoggedIn in userStore when response has not status 401', () => {
    const response = {status: 200} as Response;

    logoutOnUnauthorizedResponse(response);

    expect(userStore.setLoggedIn).not.toHaveBeenCalled();
});
