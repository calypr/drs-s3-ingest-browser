SHELL := /bin/bash

.PHONY: install dev build test test-watch typecheck lint format clean

install:
	npm install

dev:
	npm run dev & node mockServer.cjs

build:
	npm run build

test:
	npm run test

test-watch:
	npm run test:watch

typecheck:
	npm run typecheck

lint:
	npm run lint

format:
	npm run format

clean:
	rm -rf dist coverage node_modules/.tmp
