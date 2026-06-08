#!/usr/bin/env node

const command = process.argv[2] ?? "help";

if (command === "help" || command === "--help" || command === "-h") {
  console.log("martechsync commands: help, version");
} else if (command === "version" || command === "--version" || command === "-v") {
  console.log("0.1.0");
} else {
  console.error(`Unknown command: ${command}`);
  process.exitCode = 1;
}
