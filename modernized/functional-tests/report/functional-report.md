# GenApp functional test report

Total 50 · Passed 50 · Failed 0 · Skipped 0 · Pass rate 100% (threshold 90%)

| ID | Area | Test case | Result |
| --- | --- | --- | --- |
| FT-01 | System | Health endpoint reports UP | passed |
| FT-02 | System | Summary reports seeded customer range 1..10 at minimum | passed |
| FT-03 | System | Statistics count a successful customer inquiry under 01ICUS | passed |
| FT-04 | System | Statistics count a failed customer inquiry | passed |
| FT-05 | System | Unknown API route answers return code 99 | passed |
| FT-06 | Customer | Inquire seeded customer 1 | passed |
| FT-07 | Customer | Inquire seeded customer 10 | passed |
| FT-08 | Customer | Inquire unknown customer returns 01 | passed |
| FT-09 | Customer | Non-numeric customer number returns 98 | passed |
| FT-10 | Customer | Add customer issues a number at or above 1000001 | passed |
| FT-11 | Customer | Added customer can be inquired with the entered values | passed |
| FT-12 | Customer | Two added customers get different, increasing numbers | passed |
| FT-13 | Customer | Postcode is stored in upper case | passed |
| FT-14 | Customer | First name longer than 10 characters returns 98 | passed |
| FT-15 | Customer | Last name longer than 20 characters returns 98 | passed |
| FT-16 | Customer | Invalid date of birth returns 98 | passed |
| FT-17 | Customer | Malformed JSON body returns 98 | passed |
| FT-18 | Customer | A rejected add does not issue a customer number | passed |
| FT-19 | Customer | Update changes house name and home phone | passed |
| FT-20 | Customer | Update of unknown customer returns 01 | passed |
| FT-21 | Customer | Update with an over-long email returns 98 and keeps the old value | passed |
| FT-22 | Motor | Inquire seeded motor policy 1 of customer 2 | passed |
| FT-23 | Motor | Policy inquiry with the wrong customer returns 01 | passed |
| FT-24 | Motor | Policy inquiry with the wrong policy type returns 01 | passed |
| FT-25 | Endowment | Inquire seeded endowment policy 4 of customer 8 | passed |
| FT-26 | House | Inquire seeded house policy 6 of customer 4 | passed |
| FT-27 | Commercial | Inquire seeded commercial policy 9 of customer 5 | passed |
| FT-28 | Policy | Unknown policy type returns 99 | passed |
| FT-29 | Motor | Add motor policy issues a number at or above 1000001 with type M | passed |
| FT-30 | Motor | Added motor policy can be inquired with the entered values | passed |
| FT-31 | Motor | Add motor policy for an unknown customer returns 70 | passed |
| FT-32 | Motor | Add motor policy without an issue date returns 98 | passed |
| FT-33 | Motor | Add motor policy with a non-numeric premium returns 98 | passed |
| FT-34 | Motor | Add motor policy with an 8-character registration returns 98 | passed |
| FT-35 | Endowment | Add endowment policy stores type E and the flags | passed |
| FT-36 | Endowment | Endowment flag other than Y or N returns 98 | passed |
| FT-37 | House | Add house policy stores type H and the property details | passed |
| FT-38 | Commercial | Add commercial policy stores type C and the peril data | passed |
| FT-39 | Motor | Update motor policy changes colour and premium and moves lastChanged | passed |
| FT-40 | Motor | Update with a stale lastChanged returns 02 and changes nothing | passed |
| FT-41 | Motor | Update without lastChanged returns 98 | passed |
| FT-42 | Motor | Update of an unknown policy returns 01 | passed |
| FT-43 | Endowment | Update endowment policy changes the sum assured | passed |
| FT-44 | House | Update house policy changes bedrooms and value | passed |
| FT-45 | Commercial | Commercial update is not supported (99) | passed |
| FT-46 | Motor | Delete motor policy, then inquiry returns 01 | passed |
| FT-47 | Motor | Deleting an already deleted policy still succeeds | passed |
| FT-48 | House | Deleting with the wrong customer leaves the policy in place | passed |
| FT-49 | Commercial | Search by postcode SO212JN finds policy 10 of customer 1 | passed |
| FT-50 | Commercial | Search by customer and by policy number; no match returns 01 | passed |
