import "@testing-library/jest-dom";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// After every test: remove rendered components and clear the browser storage,
// so one test never affects the next one.
afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
});