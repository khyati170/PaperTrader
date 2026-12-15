import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

import Login from "../pages/Login";
import { ToastProvider } from "../context/ToastContext";
import { api } from "../api/api";

// Replace the real json-server calls with fake ones
vi.mock("../api/api", () => ({
    api: { get: vi.fn(), post: vi.fn(), put: vi.fn() },
}));

let errorSpy;

beforeEach(() => {
    api.get.mockReset();
    api.post.mockReset();
    api.put.mockReset();
    // The component logs failures with console.error. Keep the test output clean.
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => { });
});

afterEach(() => {
    errorSpy.mockRestore();
});

const renderLogin = () => {
    const onLogin = vi.fn().mockResolvedValue(undefined);

    const utils = render(
        <MemoryRouter initialEntries={["/login"]}>
            <ToastProvider>
                <Login onLogin={onLogin} />
            </ToastProvider>
        </MemoryRouter>
    );

    return { onLogin, user: userEvent.setup(), ...utils };
};

// The tab and the form both have a "Log In" / "Sign Up" button, so pick the submit one
const submitButton = (container) => container.querySelector('button[type="submit"]');

const savedUser = {
    id: 1,
    name: "Asha Verma",
    email: "asha@example.com",
    phone: "9876543210",
    password: "Secret@123",
};

describe("Login: log in tab", () => {
    it("shows the login form by default", () => {
        renderLogin();

        expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
        expect(screen.getByLabelText("Email or Phone Number")).toBeInTheDocument();
        expect(screen.getByLabelText("Password")).toBeInTheDocument();
    });

    it("shows errors when the form is submitted empty", async () => {
        const { user, container } = renderLogin();

        await user.click(submitButton(container));

        expect(screen.getByText("Enter your email or phone number")).toBeInTheDocument();
        expect(screen.getByText("Enter your password")).toBeInTheDocument();
        expect(api.get).not.toHaveBeenCalled();
    });

    it("rejects an invalid email or phone number", async () => {
        const { user, container } = renderLogin();

        await user.type(screen.getByLabelText("Email or Phone Number"), "12345");
        await user.type(screen.getByLabelText("Password"), "anything");
        await user.click(submitButton(container));

        expect(
            screen.getByText("Enter a valid email or 10-digit phone number")
        ).toBeInTheDocument();
        expect(api.get).not.toHaveBeenCalled();
    });

    it("shows an error for a wrong password", async () => {
        api.get.mockResolvedValue([savedUser]);
        const { user, container, onLogin } = renderLogin();

        await user.type(screen.getByLabelText("Email or Phone Number"), "asha@example.com");
        await user.type(screen.getByLabelText("Password"), "wrong-password");
        await user.click(submitButton(container));

        expect(
            await screen.findByText(
                "No account found with these details, or the password is incorrect."
            )
        ).toBeInTheDocument();
        expect(onLogin).not.toHaveBeenCalled();
    });

    it("logs in with the right details", async () => {
        api.get.mockResolvedValue([savedUser]);
        const { user, container, onLogin } = renderLogin();

        await user.type(screen.getByLabelText("Email or Phone Number"), "asha@example.com");
        await user.type(screen.getByLabelText("Password"), "Secret@123");
        await user.click(submitButton(container));

        expect(
            await screen.findByText("You are successfully logged in, Asha Verma!")
        ).toBeInTheDocument();
        expect(api.get).toHaveBeenCalledWith("/users?email=asha%40example.com");
        expect(onLogin).toHaveBeenCalledWith(
            expect.objectContaining({
                name: "Asha Verma",
                email: "asha@example.com",
                isDemo: false,
            })
        );
    });

    it("looks the account up by phone when a phone number is typed", async () => {
        api.get.mockResolvedValue([savedUser]);
        const { user, container } = renderLogin();

        await user.type(screen.getByLabelText("Email or Phone Number"), "9876543210");
        await user.type(screen.getByLabelText("Password"), "Secret@123");
        await user.click(submitButton(container));

        await screen.findByText("You are successfully logged in, Asha Verma!");
        expect(api.get).toHaveBeenCalledWith("/users?phone=9876543210");
    });

    it("shows a clear toast when the server request fails", async () => {
        api.get.mockRejectedValue(new Error("server replied 404 for /users"));
        const { user, container, onLogin } = renderLogin();

        await user.type(screen.getByLabelText("Email or Phone Number"), "asha@example.com");
        await user.type(screen.getByLabelText("Password"), "Secret@123");
        await user.click(submitButton(container));

        expect(
            await screen.findByText(
                "Couldn't look up your account (server replied 404 for /users)."
            )
        ).toBeInTheDocument();
        expect(onLogin).not.toHaveBeenCalled();
    });

    it("logs in the demo account without a password", async () => {
        const { user, onLogin } = renderLogin();

        await user.click(screen.getByRole("button", { name: "Try Demo Account" }));

        expect(
            await screen.findByText("Welcome, Demo Trader! Your demo portfolio is ready.")
        ).toBeInTheDocument();
        expect(onLogin).toHaveBeenCalledWith(
            expect.objectContaining({ email: "demo@papertrader.com", isDemo: true })
        );
        expect(api.get).not.toHaveBeenCalled();
    });
});

describe("Login: sign up tab", () => {
    const openSignup = async (user) => {
        await user.click(screen.getByRole("button", { name: "Sign Up" }));
    };

    const fillSignup = async (user, overrides = {}) => {
        const v = {
            name: "Asha Verma",
            age: "21",
            phone: "9876543210",
            email: "asha@example.com",
            password: "Secret@123",
            confirm: "Secret@123",
            ...overrides,
        };

        await user.type(screen.getByLabelText("Full Name"), v.name);
        await user.type(screen.getByLabelText("Age"), v.age);
        await user.type(screen.getByLabelText("Phone Number"), v.phone);
        await user.type(screen.getByLabelText("Email"), v.email);
        await user.type(screen.getByLabelText("Password"), v.password);
        await user.type(screen.getByLabelText("Confirm Password"), v.confirm);
    };

    it("switches to the sign up form", async () => {
        const { user } = renderLogin();

        await openSignup(user);

        expect(screen.getByRole("heading", { name: "Create your account" })).toBeInTheDocument();
    });

    it("shows errors when the sign up form is submitted empty", async () => {
        const { user, container } = renderLogin();
        await openSignup(user);

        await user.click(submitButton(container));

        expect(screen.getByText("Enter your full name")).toBeInTheDocument();
        expect(screen.getByText("Age is required")).toBeInTheDocument();
        expect(screen.getByText("Enter a 10-digit phone number")).toBeInTheDocument();
        expect(screen.getByText("Enter a valid email (e.g. name@gmail.com)")).toBeInTheDocument();
        expect(screen.getByText("Password must be at least 8 characters")).toBeInTheDocument();
        expect(api.get).not.toHaveBeenCalled();
    });

    it("rejects a password without a special character", async () => {
        const { user, container } = renderLogin();
        await openSignup(user);

        await fillSignup(user, { password: "Secret123", confirm: "Secret123" });
        await user.click(submitButton(container));

        expect(
            screen.getByText("Password needs one special character (! @ # $ %)")
        ).toBeInTheDocument();
    });

    it("rejects passwords that do not match", async () => {
        const { user, container } = renderLogin();
        await openSignup(user);

        await fillSignup(user, { confirm: "Different@123" });
        await user.click(submitButton(container));

        expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    });

    it("does not create a second account with the same email or phone", async () => {
        api.get.mockResolvedValue([savedUser]);
        const { user, container, onLogin } = renderLogin();
        await openSignup(user);

        await fillSignup(user);
        await user.click(submitButton(container));

        expect(
            await screen.findByText(
                "An account with this email or phone already exists. Please log in."
            )
        ).toBeInTheDocument();
        expect(api.post).not.toHaveBeenCalled();
        expect(onLogin).not.toHaveBeenCalled();
    });

    it("creates the account and logs the new user in", async () => {
        api.get.mockResolvedValue([]); // email and phone are both free
        api.post.mockResolvedValue({});
        const { user, container, onLogin } = renderLogin();
        await openSignup(user);

        await fillSignup(user);
        await user.click(submitButton(container));

        expect(
            await screen.findByText(
                "Welcome, Asha Verma! $50,000 virtual cash has been added to your wallet."
            )
        ).toBeInTheDocument();
        expect(api.post).toHaveBeenCalledWith(
            "/users",
            expect.objectContaining({
                name: "Asha Verma",
                email: "asha@example.com",
                phone: "9876543210",
            })
        );
        expect(onLogin).toHaveBeenCalledWith(
            expect.objectContaining({ email: "asha@example.com", balance: 50000 })
        );
    });
});