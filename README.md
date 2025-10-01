# GLEIF LEI Proof of Concept

A TypeScript CLI tool for resolving company entities to Legal Entity Identifiers (LEI) using the GLEIF API.

## Quick Start

```bash
# Install dependencies
pnpm install

# Run with dev mode (recommended for development)
pnpm dev resolve --name "Apple Inc." --country US

# Or build and run production version
pnpm build
pnpm start resolve --name "Apple Inc." --country US --related
```

## What is LEI?

The Legal Entity Identifier (LEI) is a global, standardized ID for companies, banks, funds, and other legal entities. It's maintained by GLEIF (Global Legal Entity Identifier Foundation) and provides:

- Basic reference data (official name, addresses, country, registry ID)
- Ownership relationships (direct/ultimate parent, children, fund relationships)
- Cross-jurisdictional entity matching

Documentation: https://www.gleif.org/en/about-lei/introducing-the-legal-entity-identifier-lei

## Features

- ✅ Search by tax ID / registry ID
- ✅ Search by legal name + country
- ✅ Fuzzy search fallback
- ✅ Fetch relationship data (parents/children)
- ✅ CLI interface with multiple input options
- ✅ JSON file output
- ✅ Handles edge cases (multiple matches, expired LEIs, missing data)

## Installation

```bash
pnpm install
```

## Usage

### CLI Commands

The main command is `resolve` which accepts entities either via CLI flags or from a JSON file.

#### Example 1: Single entity with CLI flags

```bash
pnpm dev resolve --taxId 33000167000146 --country BR --related
```

#### Example 2: Entity by name only

```bash
pnpm dev resolve --name "Apple Inc." --country US
```

#### Example 3: Multiple entities from file

```bash
pnpm dev resolve --input fixtures/inputs.json --related
```

#### Example 4: Custom output directory

```bash
pnpm dev resolve --input fixtures/inputs.json --outDir ./results
```

### CLI Options

- `--taxId <id>` - Tax ID or local registry ID
- `--name <name>` - Legal entity name
- `--country <code>` - ISO-2 country code (e.g., US, BR, MX)
- `--input <file>` - JSON file with entity/entities to resolve
- `--related` - Include related LEIs (parents/children)
- `--outDir <dir>` - Output directory for results (default: `./out`)

### Input Format

When using `--input`, provide a JSON file with either:

**Single entity:**
```json
{
  "taxId": "1234567890",
  "name": "ACME Holdings",
  "country": "BR"
}
```

**Multiple entities:**
```json
[
  {
    "taxId": "33000167000146",
    "name": "Petróleo Brasileiro S.A. - Petrobras",
    "country": "BR"
  },
  {
    "name": "Apple Inc.",
    "country": "US"
  }
]
```

All fields are optional, but each entity must have at least `taxId` or `name`.

### Output Format

Each entity generates a separate JSON file in the output directory:

```json
{
  "input": {
    "taxId": "1234567890",
    "name": "ACME Holdings",
    "country": "BR"
  },
  "strategy": "taxId",
  "matches": [
    {
      "id": "549300ZTTY8MHF1DFX24",
      "attributes": {
        "lei": "549300ZTTY8MHF1DFX24",
        "entity": {
          "legalName": {
            "name": "ACME Holdings",
            "language": "en"
          },
          "legalAddress": {
            "country": "BR"
          },
          "registrationAuthority": {
            "id": "RA000055",
            "registrationAuthorityEntityID": "1234567890"
          }
        }
      }
    }
  ],
  "related": {
    "directParent": { "id": "..." },
    "ultimateParent": { "id": "..." },
    "directChildren": [{ "id": "..." }],
    "ultimateChildren": []
  }
}
```

**Fields:**
- `input` - Original search parameters
- `strategy` - Which search method found results: `taxId`, `name`, `fuzzy`, or `none`
- `matches` - Array of LEI records found (empty if none)
- `related` - Relationship data (only if `--related` flag used and matches found)

## Search Strategy

The tool tries multiple strategies in order:

1. **Tax ID search** - If `taxId` is provided, searches GLEIF registry IDs
2. **Exact name search** - If no match, tries exact legal name (with optional country filter)
3. **Fuzzy search** - If still no match, tries full-text search for partial/fuzzy matches

The `strategy` field in the output indicates which method succeeded.

## Edge Cases Handled

- ✅ **Multiple matches** - All matches returned in results array
- ✅ **No matches** - Returns empty matches array with `strategy: "none"`
- ✅ **Country mismatches** - Country filter applied when provided
- ✅ **Registry ID variations** - GLEIF API handles different registry formats
- ✅ **Expired LEIs** - Returned in results (check `attributes.registration.registrationStatus`)
- ✅ **Missing relationship data** - Returns empty/null fields gracefully
- ✅ **API errors** - Caught and logged without crashing
- ✅ **Invalid JSON** - Proper error messages

## Building for Production

```bash
pnpm build
pnpm start resolve --input fixtures/inputs.json
```

## Project Structure

```
gleif-lei-poc/
├── src/
│   ├── cli.ts              # CLI entry point
│   ├── types.ts            # TypeScript interfaces
│   ├── gleif-client.ts     # GLEIF API client
│   ├── resolver.ts         # Resolution logic
│   └── output-writer.ts    # File output handler
├── fixtures/
│   └── inputs.json         # Example input data
├── out/                    # Output directory (generated)
├── package.json
├── tsconfig.json
└── README.md
```

## API Reference

This tool uses the [GLEIF API v1](https://api.gleif.org/api/v1/docs):

- **LEI Records**: `/lei-records` - Search and retrieve LEI data
- **Relationships**: `/relationship-records` - Parent/child entity relationships

## License

MIT
