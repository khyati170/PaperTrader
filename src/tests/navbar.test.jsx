import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi } from "vitest";

// If your file is named navbar.jsx (small n), change this path to "../components/navbar"
import Navbar from "../components/navbar";
import { ToastProvider } from "../context/ToastContext";

const renderNavbar = (props = {}) => {
    const onLogout = vi.fn();

    render(
        <MemoryRouter>
            <ToastProvider>
                <Navbar isAuthenticated={true} balance={123.45} onLogout={onLogout} {...props} />
            </ToastProvider>
        </MemoryRouter>
    );

    return { onLogout, user: userEvent.setup() };
};

describe("navbar: links", () => {
    it("shows all the page links", () => {
        renderNavbar();

        ["Home", "Market", "Portfolio", "Watchlist", "News", "Learn"].forEach((name) => {
            expect(screen.getByRole("link", { name })).toBeInTheDocument();
        });
    });
});

describe("navbar: logged out", () => {
    it("shows a Login link and no balance or Logout button", () => {
        renderNavbar({ isAuthenticated: false });

        expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
        expect(screen.queryByRole("button", { name: "Logout" })).not.toBeInTheDocument();
        expect(screen.queryByText("Balance")).not.toBeInTheDocument();
    });
});

describe("navbar: logged in", () => {
    it("shows the balance and a Logout button", () => {
        renderNavbar();

        expect(screen.getByText("Balance")).toBeInTheDocument();
        expect(screen.getByText("$123.45")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Logout" })).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "Login" })).not.toBeInTheDocument();
    });

    it("asks for confirmation before logging out", async () => {
        const { user, onLogout } = renderNavbar();

        await user.click(screen.getByRole("button", { name: "Logout" }));

        expect(screen.getByText("Log out?")).toBeInTheDocument();
        expect(screen.getByText("Are you sure you want to log out?")).toBeInTheDocument();
        expect(onLogout).not.toHaveBeenCalled();
    });

    it("stays logged in when the user chooses 'Stay Logged In'", async () => {
        const { user, onLogout } = renderNavbar();

        await user.click(screen.getByRole("button", { name: "Logout" }));
        await user.click(screen.getByRole("button", { name: "Stay Logged In" }));

        expect(screen.queryByText("Log out?")).not.toBeInTheDocument();
        expect(onLogout).not.toHaveBeenCalled();
    });

    it("logs out and shows a toast when the user confirms", async () => {
        const { user, onLogout } = renderNavbar();

        await user.click(screen.getByRole("button", { name: "Logout" }));
        await user.click(screen.getByRole("button", { name: "Yes, Log Out" }));

        expect(onLogout).toHaveBeenCalledTimes(1);
        expect(await screen.findByText("You have been logged out.")).toBeInTheDocument();
        expect(screen.queryByText("Log out?")).not.toBeInTheDocument();
    });
});