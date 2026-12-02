// Laravel-style information architecture: each section owns one file.
import core from "./core.mjs";
import laravel from "./laravel.mjs";
import nativeDesktop from "./native-desktop.mjs";
import ecosystem from "./ecosystem.mjs";
import community from "./community.mjs";

export const sidebar = [...core, ...laravel, ...nativeDesktop, ...ecosystem, ...community];
