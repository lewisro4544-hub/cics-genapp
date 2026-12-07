# GenApp — Detailed Technical Analysis Document

| | |
| --- | --- |
| Document ID | `GENAPP-TAD` |
| Version | **1.0.0** (2026-12-07) |
| Source repository | https://github.com/lewisro4544-hub/cics-genapp |
| Analysed commit | `f6f3f4b2580d31b7d8dcc31ce3e3676f4cceaaaa` (`main`) |
| Analysis sources | Devin Wiki for this repository (https://app.devin.ai/wiki/lewisro4544-hub/cics-genapp), cross-checked line by line against `base/src`, `base/cntl`, `base/data` and the `base/*.md` guides |

This is the authoritative technical source for the Figma design pages, the
modernized Spring Boot + React implementation, the functional test cases
and the post-deployment Playwright scripts. Section 9 contains the
acceptance scenarios that the Playwright scripts must be derived from.
Where the Devin Wiki and the source disagree, the source wins and the
difference is recorded in section 8.

## 1. Purpose of the application

GenApp (General Insurance Application) is IBM's sample back-office system
for a general insurer, originally IBM SupportPac CB12. It runs in one CICS
TS region, is driven from 3270 terminals, and stores data in Db2 with a
mirror copy in two VSAM KSDS files. It manages **customers** and four kinds
of **policy**: motor (`M`), endowment/life (`E`), house (`H`) and
commercial property (`C`).

## 2. Source inventory

| Path | Count | Content |
| --- | --- | --- |
| `base/src/*.cbl` | 31 | COBOL programs (presentation, business logic, Db2 access, VSAM access, utilities) |
| `base/src/*.cpy` | 13 | Copybooks: `lgcmarea` (COMMAREA), `lgpolicy` (Db2 row layouts and lengths), `pollook`/`polloo2`, nine `soa*` web-service records |
| `base/src/ssmap.bms` | 1 | BMS mapset `SSMAP` with maps `SSMAPC1`, `SSMAPP1`–`SSMAPP4` (and an unused claim map `SSMAPP5`) |
| `base/cntl/*.jcl` | 29 | Compile, BMS assembly, Db2 create/bind/delete, CSD definitions, VSAM load, CICSPlex SM, WSIM and web-service assistant jobs |
| `base/data/` | 2 | `ksdscust.txt` (10 customer records, LRECL 225), `ksdspoly.txt` (10 policy records, LRECL 64) |
| `base/exec/*.rexx` | 2 | `cust1`/`mac1` — ISPF edit macros that customise the JCL |
| `base/wsim/` | 40 | Workload Simulator scripts and random-data tables |
| `base/event-bindings/` | 1 | `Transaction_Counters.evbind` CICS event binding |
| `base/bin/install.sh` | 1 | USS installer that copies members into `<userid>.GENAPP.*` data sets |

## 3. Architecture and program dependencies

Three layers, each called from the one above with `EXEC CICS LINK` and a
single 32,500-byte `DFHCOMMAREA` (`lgcmarea.cpy`):

```
3270 terminal
   │  BMS mapset SSMAP
   ▼
Presentation     LGTESTC1 (SSC1)  LGTESTP1 (SSP1)  LGTESTP2 (SSP2)  LGTESTP3 (SSP3)  LGTESTP4 (SSP4)
   │  LINK
   ▼
Business logic   LGICUS01 LGACUS01 LGUCUS01        LGIPOL01 LGAPOL01 LGUPOL01 LGDPOL01
   │  LINK
   ▼
Data (Db2)       LGICDB01 LGACDB01 LGUCDB01        LGIPDB01 LGAPDB01 LGUPDB01 LGDPDB01
                 LGACDB02 (customer_secure)
   │  LINK
   ▼
Data (VSAM)      LGICVS01 LGACVS01 LGUCVS01        LGIPVS01 LGAPVS01 LGUPVS01 LGDPVS01
Utilities        LGSTSQ (error queue)  LGSETUP (LGSE)  LGASTAT1 (LGST)  LGWEBST5 (SSST)
```

| Transaction | Program | Function |
| --- | --- | --- |
| `SSC1` | `LGTESTC1` | Customer menu: 1 Inquiry, 2 Add, 4 Update |
| `SSP1` | `LGTESTP1` | Motor policy menu: 1 Inquiry, 2 Add, 3 Delete, 4 Update |
| `SSP2` | `LGTESTP2` | Endowment ("Life") policy menu: 1–4 as above |
| `SSP3` | `LGTESTP3` | House policy menu: 1–4 as above |
| `SSP4` | `LGTESTP4` | Commercial policy menu: 1 Inquiry, 2 Add, 3 Delete (no update) |
| `LGSE` | `LGSETUP` | Re-create named counters and the `GENACNTL` control queue |
| `LGST` | `LGASTAT1` | Count each business request by request id and return code |
| `SSST` | `LGWEBST5` | Copy the counters to a queue for a statistics dashboard |
| `LGCF`/`LGPF` | `LGICVS01`/`LGIPVS01` | Pick a random customer / policy key from VSAM for WSIM |

Request ids placed in `CA-REQUEST-ID` by the presentation layer:

| Area | Inquiry | Add | Update | Delete |
| --- | --- | --- | --- | --- |
| Customer | `01ICUS` | `01ACUS` | `01UCUS` | — |
| Motor | `01IMOT` | `01AMOT` | `01UMOT` | `01DMOT` |
| Endowment | `01IEND` | `01AEND` | `01UEND` | `01DEND` |
| House | `01IHOU` | `01AHOU` | `01UHOU` | `01DHOU` |
| Commercial | `01ICOM`, `02ICOM`, `03ICOM`, `05ICOM` | `01ACOM` | — | `01DCOM` |

## 4. Data model

### 4.1 Db2 tables (`base/cntl/db2cre.jcl`)

| Table | Columns | Keys |
| --- | --- | --- |
| `customer` | `customerNumber` INTEGER IDENTITY (start 1000001), `firstName` CHAR(10), `lastName` CHAR(20), `dateOfBirth` DATE, `houseName` CHAR(20), `houseNumber` CHAR(4), `postcode` CHAR(8), `phonehome` CHAR(20), `phonemobile` CHAR(20), `emailaddress` CHAR(100) | PK `customerNumber` |
| `customer_secure` | `customerNumber`, `customerPass` CHAR(32), `state_indicator` CHAR(1), `pass_changes` INTEGER | PK = FK → `customer`, cascade delete |
| `policy` | `policyNumber` INTEGER IDENTITY (start 1000001), `customerNumber` INTEGER NOT NULL, `issueDate` DATE, `expiryDate` DATE, `policyType` CHAR(1), `lastChanged` TIMESTAMP NOT NULL, `brokerId` INTEGER, `brokersReference` CHAR(10), `payment` INTEGER, `commission` SMALLINT | PK `policyNumber`; FK `customerNumber` → `customer`, cascade delete |
| `endowment` | `policyNumber`, `equities` CHAR(1), `withProfits` CHAR(1), `managedFund` CHAR(1), `fundName` CHAR(10), `term` SMALLINT, `sumAssured` INTEGER, `lifeAssured` CHAR(31), `paddingData` VARCHAR(32606) | PK = FK → `policy`, cascade delete |
| `house` | `policyNumber`, `propertyType` CHAR(15), `bedrooms` SMALLINT, `value` INTEGER, `houseName` CHAR(20), `houseNumber` CHAR(4), `postcode` CHAR(8) | PK = FK → `policy`, cascade delete |
| `motor` | `policyNumber`, `make` CHAR(15), `model` CHAR(15), `value` INTEGER, `regNumber` CHAR(7), `colour` CHAR(8), `cc` SMALLINT, `yearOfManufacture` DATE, `premium` INTEGER, `accidents` INTEGER | PK = FK → `policy`, cascade delete |
| `commercial` | `policyNumber`, `requestDate` TIMESTAMP, `startDate` DATE, `renewalDate` DATE, `address` CHAR(255), `zipcode` CHAR(8), `latitudeN` CHAR(11), `longitudeW` CHAR(11), `customer` CHAR(255), `propertyType` CHAR(255), `firePeril` SMALLINT, `firePremium` INTEGER, `crimePeril` SMALLINT, `crimePremium` INTEGER, `floodPeril` SMALLINT, `floodPremium` INTEGER, `weatherPeril` SMALLINT, `weatherPremium` INTEGER, `status` SMALLINT, `rejectionReason` CHAR(255) | PK = FK → `policy`, cascade delete |
| `claim` | `claimNumber` IDENTITY (start 1000001), `policyNumber`, `claimDate`, `paid`, `value`, `cause` CHAR(255), `observations` CHAR(255) | FK → `policy`, cascade delete. No program reads or writes it. |

### 4.2 COMMAREA (`lgcmarea.cpy`) — the input/output contract

Header: `CA-REQUEST-ID` X(6), `CA-RETURN-CODE` 9(2), `CA-CUSTOMER-NUM` 9(10),
followed by one of these request-specific layouts.

| Layout | Fields (COBOL picture) |
| --- | --- |
| Customer | first name X(10), last name X(20), DOB X(10), house name X(20), house number X(4), postcode X(8), number of policies 9(3), phone mobile X(20), phone home X(20), email X(100) |
| Policy common | policy number 9(10), issue date X(10), expiry date X(10), last changed X(26), broker id 9(10), brokers reference X(10), payment 9(6) |
| Endowment | with profits X, equities X, managed fund X, fund name X(10), term 99, sum assured 9(6), life assured X(31) |
| House | property type X(15), bedrooms 9(3), value 9(8), house name X(20), house number X(4), postcode X(8) |
| Motor | make X(15), model X(15), value 9(6), registration X(7), colour X(8), cc 9(4), manufactured X(10), premium 9(6), accidents 9(6) |
| Commercial | address X(255), postcode X(8), latitude X(11), longitude X(11), customer X(255), property type X(255), fire/crime/flood/weather peril 9(4) each, fire/crime/flood/weather premium 9(8) each, status 9(4), reject reason X(255) |

All dates are text in `yyyy-mm-dd` form. All money values are whole numbers.

### 4.3 VSAM files

`KSDSCUST` (key = 10-digit customer number) and `KSDSPOLY` (key = type
letter + 10-digit customer number + 10-digit policy number, 21 bytes). Every
Db2 add/update/delete is followed by the matching VSAM write in the same
unit of work.

### 4.4 Seed data (Db2 inserts in `db2cre.jcl`)

Customers:

| No. | First | Last | DOB | House name | House no. | Postcode | Phone home | Phone mobile | Email |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Andrew | Pandy | 1950-07-11 | | 34 | PI101OO | 01962 811234 | 07799 123456 | A.Pandy@beebhouse.com |
| 2 | Scott | Tracey | 1965-09-30 | Tracey Island | 1 | TB14TV | 001 911911 | | REFROOM@TBHOLDINGS.COM |
| 3 | John | Noakes | 1934-03-06 | | 70 | HX116BP | 0207 325656 | 09008 329855 | Noaksey@beebhouse.com |
| 4 | Louis | Pug | 1969-09-06 | Picnic Basket | 21 | PP159DD | 0208 344344 | | |
| 5 | Graham | Cuthbert | 1967-01-03 | | 55 | TR68BK | 0208 344344 | 01101 499787 | A.Cut@CG.co.uk |
| 6 | Brian | Cant | 1933-07-12 | | 58 | IP221PL | 01855 122134 | | CANT@beebhouse.com |
| 7 | Troy | Tempest | 1964-10-04 | The Ray | 48 | ST106RY | | | TROYT@BUSCOMM.COM |
| 8 | Johnny | Morris | 1961-06-20 | | 72 | BS83HA | 0345 245245 | 0345 245245 | JM@ZOOLAND.CO.UK |
| 9 | Micky | Murphy | 1966-01-03 | | 51 | CA316RN | | | |
| 10 | Susan | Stranks | 1938-12-02 | | 68 | W1A4WW | 0207 845845 | | |

Each customer also has a `customer_secure` row (password hash
`5732fec825535eeafb8fac50fee3a8aa`, state `N`, 0 changes).

Policies:

| Policy | Customer | Type table | `policy.policyType` | Issue | Expiry | Last changed |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | motor | M | 2011-05-11 | 2012-05-10 | 2011-05-11 17:12:17 |
| 2 | 10 | motor | M | 2011-10-31 | 2012-10-30 | 2011-10-31 10:22:46 |
| 3 | 5 | motor | M | 2011-09-08 | 2012-09-07 | 2011-09-08 13:14:45 |
| 4 | 8 | endowment | E | 2011-08-05 | 2012-08-04 | 2011-08-05 10:45:19 |
| 5 | 3 | endowment | E | 2011-10-01 | 2012-09-30 | 2011-10-01 09:31:22 |
| 6 | 4 | house | H | 2011-09-01 | 2011-12-31 | 2011-09-01 22:32:42 |
| 7 | 6 | house | C (see 8.3) | 2011-10-05 | 2012-10-04 | 2011-10-09 16:50:00 |
| 8 | 9 | house | H | 2011-08-12 | 2012-08-11 | 2011-08-12 11:11:01 |
| 9 | 5 | commercial | C | 2011-09-23 | 2012-09-22 | 2011-09-23 17:00:44 |
| 10 | 1 | commercial | C | 2011-08-22 | 2012-08-21 | 2011-08-22 12:13:01 |

All ten have broker id 0, blank brokers reference, payment 0, commission 0.

| Motor | Make | Model | Value | Reg | Colour | CC | Manufactured | Premium | Accidents |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | FORD | KA | 8500 | LL60LOO | ORANGE | 1000 | 1999-07-19 | 450 | 0 |
| 2 | VOLKSWAGEN | BEETLE | 600 | A567WWR | PURPLE | 1200 | 1968-10-31 | 700 | 1 |
| 3 | DENNIS | ENGINE | 23500 | FIRE1 | RED | 5000 | 1973-05-13 | 2850 | 12 |

| Endowment | With profits | Equities | Managed fund | Fund name | Term | Sum assured | Life assured |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 4 | Y | Y | N | LIONTMR | 5 | 12500 | J. MORRIS |
| 5 | N | N | N | SHEPPA | 10 | 50000 | Shep |

| House | Property type | Bedrooms | Value | House name | House no. | Postcode |
| --- | --- | --- | --- | --- | --- | --- |
| 6 | HOUSE | 5 | 1500000 | | 5 | SO211UP |
| 7 | FARM | 8 | 3750000 | HOME FARM | 4 | SO529ED |
| 8 | FLAT | 1 | 260000 | | 12b | E15WW |

| Commercial | Address | Postcode | Lat | Long | Customer | Property type | Fire | Crime | Flood | Weather | Status | Reject reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 9 | TURF MOOR | BB104BX | 53.78847 | -2.230325 | Burnley Football Club | STADIUM | 1 / 44000 | 2 / 25000 | 3 / 15000 | 4 / 6000 | 1 | ACTIVE |
| 10 | HURSLEY PARK | SO212JN | 51.026701 | -1.398903 | IBM | OFFICES | 3 / 8000 | 3 / 25000 | 5 / 2000 | 4 / 5000 | 1 | ACTIVE |

(Peril / premium pairs. Commercial request dates: policy 9 `2011-07-17 13:13:09`, policy 10 `2011-08-23 10:44:34`.)

## 5. Business functionality and rules

### 5.1 Return codes (`CA-RETURN-CODE`)

| Code | Meaning | Where set |
| --- | --- | --- |
| `00` | Success | all programs |
| `01` | Record not found (SQLCODE 100) | customer inquiry/update, policy inquiry/update |
| `02` | Policy changed by someone else since it was read (timestamp mismatch) | `LGUPDB01` |
| `70` | Customer does not exist (SQLCODE -530 on policy insert) | `LGAPDB01` |
| `88` / `89` | Commercial search cursor close / open failed | `LGIPDB01` |
| `90` | Database error | all Db2 programs |
| `98` | COMMAREA shorter than the request needs | business and Db2 programs |
| `99` | Request id not recognised | business and Db2 programs |

A zero-length COMMAREA abends the task with `LGCA`. A failure after the
`policy` row was inserted abends with `LGSQ`, which rolls the insert back.

### 5.2 Customer (SSC1)

- **BR-C1 Inquiry (option 1).** Read `customer` by customer number and show
  first name, last name, DOB, house name, house number, postcode, home phone,
  mobile phone and email. Not found → return code `01`, screen message
  `No data was returned.`
- **BR-C2 Add (option 2).** The customer number is always generated: from the
  named counter `GENACUSTNUM` when a counter server exists, otherwise from the
  Db2 identity column (first value 1000001). The row is inserted into
  `customer`, mirrored to VSAM, and a `customer_secure` row is added with the
  default password hash, state `N` and count 0. Screen message
  `New Customer Inserted` and the new number is displayed. Failure →
  `Error Adding Customer`.
- **BR-C3 Postcode case.** On add and update the postcode is converted to
  upper case before it is stored.
- **BR-C4 Update (option 4).** A two-step dialogue: the customer is read and
  displayed, the user edits the fields, then all nine descriptive columns are
  rewritten. Message `Customer details updated`. Unknown customer → code `01`
  (`No data was returned.` at the read step, `Error Updating Customer` at the
  write step). Customers have no timestamp check.
- **BR-C5** There is no customer delete and no customer list or search.
- **BR-C6** `CA-NUM-POLICIES` is always returned as `00`; the application
  never lists the policies of a customer.
- **BR-C7** Any other option → `Please enter a valid option`.

### 5.3 Policies common to motor, endowment and house (SSP1–SSP3)

- **BR-P1 Inquiry (option 1).** Needs both customer number and policy number.
  The SQL joins `policy` to the type table (`motor`, `endowment` or `house`)
  and filters on both numbers. No match → code `01`,
  `No data was returned.` A policy is therefore only visible on the menu
  whose type table holds its row, and only with the owning customer number.
- **BR-P2 Add (option 2).** Inserts a `policy` row (policy number from the
  identity column, first value 1000001; `policyType` M/E/H/C from the request
  id; `lastChanged` = current timestamp; broker id 0, brokers reference blank,
  payment 0 because the 3270 screens have no such fields) and then the type
  row. Both succeed or neither is kept. Customer number not in `customer` →
  code `70`, message `Customer does not exist`. Messages on success:
  `New Motor Policy Inserted`, `New Life Policy Inserted`,
  `New House Policy Inserted`, `New Commercial Policy Inserted`; the new policy
  number is displayed.
- **BR-P3 Delete (option 3).** Deletes from `policy` where customer number and
  policy number match; the type row goes with it through the cascade rule.
  Messages `Motor Policy Deleted`, `Life Policy Deleted`,
  `House Policy Deleted`, `Commercial Policy Deleted`. The source comment in
  `LGDPDB01` states that "record not found" is to be treated as success
  because the end result is the same (see 8.2).
- **BR-P4 Update (option 4, not available for commercial).** Two-step
  dialogue: inquiry, edit, write. `LGUPDB01` re-reads the `policy` row for the
  customer + policy number with a lock and compares its `lastChanged` with the
  value obtained by the inquiry:
  - row missing → code `01`;
  - timestamps differ → code `02`, nothing is changed;
  - equal → the type row is updated, then `policy` (issue date, expiry date,
    broker fields, `lastChanged` = current timestamp) and the new timestamp is
    returned.
  Messages `Motor Policy Updated`, `Life Policy Updated`,
  `House Policy Updated`; failure `Error Updating … Policy`.
- **BR-P5** The update does not change `payment` or `commission`.

### 5.4 Type-specific fields

| Menu | Screen fields |
| --- | --- |
| Motor (SSP1) | issue date, expiry date, car make, car model, car value, registration, car colour, CC, manufacture date, policy premium, number of accidents |
| Endowment (SSP2) | issue date, expiry date, fund name, term, sum assured, life assured, with profits (Y/N), equities (Y/N), managed funds (Y/N) |
| House (SSP3) | issue date, expiry date, property type, bedrooms, house value, house name, house number, postcode |
| Commercial (SSP4) | start (issue) date, expiry date, address, postcode, latitude/longitude, customer name, property type, fire/crime/flood/weather peril and premium, status, reject reason |

### 5.5 Commercial (SSP4)

- **BR-B1 Inquiry** chooses one of four lookups from the keys that are filled in:
  customer + policy number (`01ICOM`); policy number only (`02ICOM`);
  customer number only (`03ICOM`, cursor over that customer's commercial
  policies); postcode only (`05ICOM`, cursor over commercial policies with that
  postcode). The cursors stop after 20 rows. No match → `No data was returned.`
- **BR-B2 Add** stores the issue date as `startDate`, the expiry date as
  `renewalDate` and the policy timestamp as `requestDate`, plus all the fields
  in 5.4. Unknown customer → code `70`.
- **BR-B3 Delete** as BR-P3.
- **BR-B4** There is no commercial update: SSP4 has no option 4 and
  `LGUPOL01`/`LGUPDB01` reject any commercial update request with code `99`.

### 5.6 Supporting functions

- **BR-S1 Setup (`LGSE`).** Deletes and re-defines the named counters and
  rewrites the control queue `GENACNTL` with `LOW CUSTOMER=` and
  `HIGH CUSTOMER=` — the range of customer numbers in use.
- **BR-S2 Statistics (`LGST`/`SSST`).** `LGASTAT1` keeps one counter per
  request id and outcome (for example `GENA01ICUS00` successful customer
  inquiries, `GENA01ICUS99` failed ones). `LGWEBST5` copies them to a queue for
  display.
- **BR-S3 Error log.** Every Db2 failure is written by `LGSTSQ` to queue
  `GENAERRS` with date, time, program, customer number, policy number, SQL
  request and SQLCODE.

## 6. Transaction flows

```
Customer inquiry   SSC1 → LGTESTC1 → LGICUS01 → LGICDB01 (SELECT customer)
Customer add       SSC1 → LGTESTC1 → LGACUS01 → LGACDB01 (INSERT customer) → LGACVS01 (VSAM) → LGACDB02 (INSERT customer_secure)
Customer update    SSC1 → LGTESTC1 → LGICUS01 … edit … → LGUCUS01 → LGUCDB01 (UPDATE customer) → LGUCVS01
Policy inquiry     SSPn → LGTESTPn → LGIPOL01 → LGIPDB01 (SELECT policy ⋈ type table)
Policy add         SSPn → LGTESTPn → LGAPOL01 → LGAPDB01 (INSERT policy, INSERT type row) → LGAPVS01
Policy update      SSPn → LGTESTPn → LGIPOL01 … edit … → LGUPOL01 → LGUPDB01 (compare lastChanged, UPDATE type row, UPDATE policy) → LGUPVS01
Policy delete      SSPn → LGTESTPn → LGDPOL01 → LGDPDB01 (DELETE policy, cascade) → LGDPVS01
```

Each 3270 interaction is one unit of work; a non-zero return code on add or
delete triggers `SYNCPOINT ROLLBACK`.

## 7. Modernization target

### 7.1 Architecture

| Layer | Choice | Replaces |
| --- | --- | --- |
| Frontend | React 18 + TypeScript + Vite single-page app, served by nginx | BMS maps and `LGTEST*` presentation programs |
| Backend | Spring Boot 3 (Java 21, Maven): REST controllers → services → Spring Data JPA repositories | `LG*US01`/`LG*POL01` business programs and `LG*DB01` Db2 programs |
| Database | Relational schema identical to 4.1 (H2 in-memory, loaded from the Db2 seed in 4.4 at start-up) | Db2 |
| Errors | JSON error body carrying the legacy return code; application log | `CA-RETURN-CODE`, `GENAERRS` |
| Delivery | Docker images, Artifact Registry, two Cloud Run services, GitHub Actions | JCL compile/bind/CSD jobs |

### 7.2 REST API

| Legacy request | Endpoint | Success | Errors |
| --- | --- | --- | --- |
| `01ICUS` | `GET /api/customers/{customerNumber}` | 200 customer | 404 / `01` |
| `01ACUS` | `POST /api/customers` | 201 customer with generated number | 400 / `98` |
| `01UCUS` | `PUT /api/customers/{customerNumber}` | 200 customer | 404 / `01`, 400 / `98` |
| `01IMOT`, `01IEND`, `01IHOU`, `01ICOM` | `GET /api/customers/{customerNumber}/policies/{type}/{policyNumber}` | 200 policy | 404 / `01` |
| `01A***` | `POST /api/customers/{customerNumber}/policies/{type}` | 201 policy with generated number and `lastChanged` | 422 / `70`, 400 / `98` |
| `01U***` | `PUT /api/customers/{customerNumber}/policies/{type}/{policyNumber}` | 200 policy with new `lastChanged` | 404 / `01`, 409 / `02`, 400 / `98`, 400 / `99` for commercial |
| `01D***` | `DELETE /api/customers/{customerNumber}/policies/{type}/{policyNumber}` | 204 | — |
| `02ICOM`, `03ICOM`, `05ICOM` | `GET /api/policies/commercial?policyNumber=` or `?customerNumber=` or `?postcode=` | 200 list (max 20) | 404 / `01` when empty, 400 / `98` when no key |
| `LGSE` | `POST /api/setup` | 200 `{lowCustomer, highCustomer, customers, policies}` | — |
| `LGST`/`SSST` | `GET /api/statistics` | 200 counters per request id | — |
| — | `GET /api/health` | 200 `{status:"UP"}` | — |

`{type}` is `motor`, `endowment`, `house` or `commercial`; anything else →
400 / `99`. Error body:
`{"returnCode":"01","message":"No data was returned.","details":[…]}`.

Field names in JSON: customer — `customerNumber, firstName, lastName,
dateOfBirth, houseName, houseNumber, postcode, phoneHome, phoneMobile,
emailAddress`; policy common — `policyNumber, customerNumber, policyType,
issueDate, expiryDate, lastChanged, brokerId, brokersReference, payment`;
motor — `make, model, value, regNumber, colour, cc, manufactured, premium,
accidents`; endowment — `withProfits, equities, managedFund, fundName, term,
sumAssured, lifeAssured`; house — `propertyType, bedrooms, value, houseName,
houseNumber, postcode`; commercial — `address, postcode, latitude, longitude,
customer, propertyType, firePeril, firePremium, crimePeril, crimePremium,
floodPeril, floodPremium, weatherPeril, weatherPremium, status,
rejectionReason`.

### 7.3 Validation (modern form of the COMMAREA length check, code `98`)

- Text may not be longer than its COBOL picture in 4.2.
- Numbers must be whole, not negative and fit the picture
  (for example motor value ≤ 999999, CC ≤ 9999, term ≤ 99, bedrooms ≤ 999,
  house value ≤ 99999999, peril ≤ 9999, commercial premium ≤ 99999999).
- Dates must be valid `yyyy-mm-dd`. Issue and expiry date are required for a
  policy. Endowment flags must be `Y` or `N`.
- `lastChanged` is required on update.
- Trailing blanks of Db2 `CHAR` columns are not returned.

### 7.4 User interface

One page per legacy menu plus a home page: **Dashboard** (entry points,
backend status, setup and statistics), **Customers**, **Motor**,
**Endowment**, **House**, **Commercial**. Each page keeps the legacy
operations as actions (Inquire, Add, Update, Delete) and shows the legacy
screen messages listed in section 5.

### 7.5 Not carried over

VSAM mirror files and two-phase commit; named counter server, coupling
facility and temporary storage queues; CICSPlex SM topology; Workload
Simulator scripts; SOAP web-service wrappers (`soa*`, `wsa*`); the event
binding; the `claim` table and the unused `SSMAPP5` claim map; the password
functions of `customer_secure` (the row is still created for parity).

## 8. Risks, constraints and decisions

1. **Wiki corrections.** The Devin Wiki describes return code `01` as a
   warning and `LGWEBST5` as a web entry point. In the source, `01` means
   "not found" and `LGWEBST5` copies statistics counters. This document
   follows the source.
2. **Delete of a missing policy.** `LGDPDB01` states the intent "treat
   SQLCODE 100 as successful", but its `IF SQLCODE NOT EQUAL 0` returns `90`.
   Decision: implement the stated intent — delete is idempotent and always
   succeeds for a well-formed request.
3. **Policy 7.** `db2cre.jcl` gives policy 7 `policyType` `C` but puts its
   detail row in `house`; `ksdspoly.txt` and `Reference.md` call it a house
   policy. Because inquiry joins on the type table, policy 7 behaves as a
   house policy of customer 6 and is not reachable from the commercial menu.
   The seed is loaded unchanged.
4. **Update return code overwritten.** After setting `01` or `02`,
   `LGUPDB01` runs `CLOSE-PCURSOR`, which moves `00` to the return code when
   the close works. Decision: report `01` and `02` as intended.
5. **Fixed-length and numeric fields.** `CHAR` padding, zoned decimals and
   EBCDIC ordering do not exist in the target; values are trimmed and
   validated instead (7.3).
6. **Timestamp precision.** `lastChanged` is a 26-character Db2 timestamp.
   The API returns it as text and compares it exactly on update.
7. **Customer number source.** With no counter server the identity column is
   used, so new customers and policies are numbered from 1000001.
8. **Seed differences between Db2 and VSAM** (customer 4 is `Louis` in Db2
   and `LOUIE` in VSAM; VSAM postcodes are truncated). Db2 is the system of
   record.
9. **In-memory database.** Data added in the deployed demo is lost when the
   Cloud Run instance restarts; the schema is portable to PostgreSQL/Cloud SQL.
10. **No authentication** exists in the base application; none is added.

## 9. Acceptance scenarios

These 20 scenarios are the only source for the post-deployment Playwright
scripts. Inputs and expected results come from sections 4 and 5.

| ID | Rule | Scenario | Expected result |
| --- | --- | --- | --- |
| AS-01 | 7.4 | Open the application home page | The dashboard offers Customers, Motor, Endowment, House and Commercial and reports the backend as available |
| AS-02 | BR-C1, 4.4 | Inquire customer `1` | Andrew Pandy, DOB 1950-07-11, house number 34, postcode PI101OO, home 01962 811234, mobile 07799 123456, email A.Pandy@beebhouse.com |
| AS-03 | BR-C1 | Inquire customer `999999` | `No data was returned.` |
| AS-04 | BR-C2 | Add a customer with all fields | `New Customer Inserted`; number ≥ 1000001; inquiry of that number returns the entered values |
| AS-05 | BR-C3 | Add a customer with postcode `ab12cd` | Stored and shown as `AB12CD` |
| AS-06 | BR-C4 | Add a customer, then update house name and home phone | `Customer details updated`; a new inquiry shows the new values |
| AS-07 | 7.3 | Add a customer with a 11-character first name | Rejected as invalid (code `98`); no customer number is issued |
| AS-08 | BR-P1, 4.4 | Inquire motor policy `1` of customer `2` | FORD KA, value 8500, registration LL60LOO, ORANGE, 1000 cc, manufactured 1999-07-19, premium 450, accidents 0, issue 2011-05-11, expiry 2012-05-10 |
| AS-09 | BR-P1 | Inquire motor policy `1` with customer `3` | `No data was returned.` |
| AS-10 | BR-P2 | Add a motor policy for a newly added customer | `New Motor Policy Inserted`; policy number ≥ 1000001; inquiry returns the entered values |
| AS-11 | BR-P2 | Add a motor policy for customer `999999` | `Customer does not exist` |
| AS-12 | BR-P4 | Add a motor policy, inquire it, change colour and premium, update | `Motor Policy Updated`; inquiry shows the new values |
| AS-13 | BR-P3 | Add a motor policy, delete it, inquire it | `Motor Policy Deleted`, then `No data was returned.` |
| AS-14 | BR-P1, 4.4 | Inquire endowment policy `4` of customer `8` | Fund LIONTMR, term 5, sum assured 12500, life assured J. MORRIS, with profits Y, equities Y, managed fund N |
| AS-15 | BR-P2, BR-P4 | Add an endowment policy for a new customer, then update the sum assured | `New Life Policy Inserted`, then `Life Policy Updated`; inquiry shows the new sum |
| AS-16 | BR-P1, 4.4 | Inquire house policy `6` of customer `4` | HOUSE, 5 bedrooms, value 1500000, house number 5, postcode SO211UP |
| AS-17 | BR-P2, BR-P3 | Add a house policy for a new customer, then delete it | `New House Policy Inserted`, then `House Policy Deleted` |
| AS-18 | BR-B1, 4.4 | Inquire commercial policy `9` of customer `5` | TURF MOOR, BB104BX, Burnley Football Club, STADIUM, fire 1 / 44000, crime 2 / 25000, flood 3 / 15000, weather 4 / 6000, status 1, ACTIVE |
| AS-19 | BR-B1, 4.4 | Search commercial policies by postcode `SO212JN` | Policy 10 of customer 1: HURSLEY PARK, IBM, OFFICES |
| AS-20 | BR-B2, BR-B3, BR-B4 | Add a commercial policy for a new customer, then delete it | `New Commercial Policy Inserted`, then `Commercial Policy Deleted`; the commercial page offers no update action |
