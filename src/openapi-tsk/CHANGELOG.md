# Changelog

## [1.0.0] — 2024-10-02

- Released first version

## [1.0.1] — 2024-10-04

- Exported new types

## [1.0.3] — 2024-10-04

- Fixed apiKey security scheme

## [1.0.4] — 2024-10-05

- Option to support scheme and ref scheme in produces was added

## [1.0.6] — 2024-10-13

- Added scheme to set into parameters and documentation for typical nodejs projects

## [1.1.0] — 2025-05-01

- Added option to set scheme from zod scheme

## [1.1.1] — 2025-05-03

- Documentation was updated

## [1.1.2] - 2025-06-10

- New types were added to zod converter

## [1.1.3] - 2025-06-30

- Packages were updated

## [1.1.4] - 2025-07-14

- Tags are support now

## [1.1.5] - 2025-12-23

- Packages were updated

## [1.1.6] - 2025-12-25

- Fixed issue with unknown zod types

## [1.1.7] - 2025-12-25

- Fixed issue related to server url addition

## [1.1.9] - 2025-12-25

- Added more content types in HttpContentTypeEnum
- Updated TypeDescriber to support primitive types directly

## [1.1.10] — 2026-05-24

- Origin was changed to an organization medevorg

## [1.1.11] — 2026-11-30

- Fixed describeUrlParam forcing required=true on query, header and cookie parameters; path parameters stay required
- Non-path parameters that omit `required` are now documented as optional
- Removed the unused @anatine/zod-openapi dependency
