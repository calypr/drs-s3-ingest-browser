# DRS S3 Ingest Browser

A browser application for creating GA4GH DRS records from local files, local folders, S3 objects, S3 prefixes, or authorized S3 locations exposed through AWS Storage Browser.

**This is a demo prototype for demonstration and evaluation purposes only. It is not intended for production use.**

**Caveat:** This prototype needs to be aligned with the GA4GH DRS 1.6 specification and syfon implementation for production or interoperability use.

The intended use case is a DRS write/control-plane UI:

1. A user drags local files or a folder into the browser.
2. A user pastes or drops an S3 URI such as `s3://bucket/prefix/`.
3. A user browses authorized S3 locations with AWS Storage Browser.
4. The app sends normalized registration requests to a backend DRS API.
5. The backend validates authorization, expands prefixes when appropriate, creates DRS records, and returns DRS IDs / URIs.

## Why this shape

The browser should not be trusted to create DRS objects directly. It collects user intent and metadata. The backend is responsible for:

- authenticating the user
- checking Fence, Arborist, Passport, IAM, or project-level authorization
- vending temporary scoped S3 credentials for Storage Browser
- validating bucket/prefix ownership or access
- resolving object size/checksum/ETag
- creating DRS records
- recording audit and billing metadata

## Features

- React + TypeScript + Vite
- AWS Amplify Storage Browser React component
- local file and folder drag/drop
- S3 URI registration
- batch DRS registration client
- backend OpenAPI contract stub
- unit tests for S3 URI parsing and DRS request mapping
- Makefile for local development
- IDP-Frontend-friendly CSS naming and component layout

## Install

```bash
npm install
```

## Run

```bash
make dev
```

The Vite app runs at `http://localhost:5173`.

By default, `/api/drs/*` is proxied to `http://localhost:8080`.

## Configure

Create `.env.local` if needed:

```bash
VITE_DRS_API_BASE=/api/drs
VITE_AWS_REGION=us-west-2
VITE_AWS_ACCOUNT_ID=123456789012
```

## Backend API contract

See `src/server/openapi.yaml`.

Required endpoints:

### `GET /api/drs/s3/locations`

Returns the bucket/prefix scopes visible to the current user.

Example:

```json
[
  {
    "id": "project-a-raw",
    "bucket": "my-data-bucket",
    "prefix": "project-a/raw/",
    "type": "PREFIX",
    "permissions": ["get", "list", "write"]
  }
]
```

### `POST /api/drs/s3/credentials`

Accepts the Storage Browser scope and requested permission, then returns scoped temporary credentials.

The backend should issue credentials with the smallest possible IAM scope.

### `POST /api/drs/objects/batch`

Creates DRS records from normalized inputs.

Example request:

```json
{
  "objects": [
    {
      "source": "s3-prefix",
      "name": "s3://my-data-bucket/project-a/raw/",
      "bucket": "my-data-bucket",
      "prefix": "project-a/raw/",
      "metadata": {
        "registration_mode": "external-prefix-registration"
      }
    }
  ]
}
```

Example response:

```json
[
  {
    "id": "dg.1234/example",
    "name": "s3://my-data-bucket/project-a/raw/file1.bam",
    "self_uri": "drs://drs.example.org/dg.1234/example",
    "status": "created"
  }
]
```

## Local file behavior

This project registers local file metadata. A production implementation usually needs one of two flows:

1. Browser upload first, then DRS record creation after the object lands in controlled storage.
2. DRS record reservation first, then upload using a signed URL or multipart upload session.

This scaffold leaves those server-side upload semantics explicit rather than hiding them in the UI.

## S3 prefix behavior

For `s3://bucket/prefix/`, the backend should decide whether to:

- create one DRS bundle record for the prefix
- expand the prefix and create one DRS object per S3 object
- reject the prefix if expansion would be too large
- queue a backend batch job and return an async operation ID

## Tests

```bash
make test
make typecheck
```

## Build

```bash
make build
```

## IDP-Frontend integration notes

This app is structured so it can be moved into an existing frontend monorepo:

- `src/components/*` can become a feature package
- `src/lib/drsClient.ts` can be swapped for the existing API client
- `src/styles/app.css` can be converted to existing theme tokens
- `StorageBrowserPanel` should connect to the real auth/session lifecycle

Suggested placement:

```text
packages/core/src/features/drs-s3-ingest/
```

## Security notes

- Never expose long-lived AWS credentials to the browser.
- Issue short-lived scoped credentials only after server-side authorization.
- Treat S3 URI registration as a request, not proof of ownership.
- Re-read object metadata server-side before creating DRS records.
- For external bucket registration, record provenance and validation time.
- Consider size, ETag, version ID, checksum, and last-modified drift checks.
- Audit every DRS registration request with user, client, issuer, project, bucket, prefix, and result.
