# NetworkMap discovery templates

NetworkMap downloads the catalog, matches model and firmware locally and asks before installing a new package. The executable and private application data do not belong here.

## Contributing

1. Choose a unique lowercase package ID. Add a new file under `packages/<id>/<version>.json`. Use a stable numeric version and leave earlier releases intact.
2. Start from [the ProVision example](packages/aruba-provision-mac/1.0.0.json). Set the OS to the exact discovery family label or `Unknown` for unrecognized platforms. List exact model numbers and firmware builds or dotted trains such as `WC.16.*`.
3. Use one command per collector from [the approved vocabulary](commands.json). Omitting the parser selects the built-in parser. Never include scripts, real command output, customer details, configs, serials, device identifiers, secrets or connection data. Use a public alias for the author.
4. Test locally with NetworkMap and synthetic samples. Run `node validate.mjs` using Node 22 or later. Submit only the new package in a draft pull request. The catalog is regenerated on merge.
5. Maintainers review compatibility, privacy, field mappings and test results before merging. A package is marked verified only when a maintainer adds its exact SHA-256 under `id@version` in `verified.json` following independent testing. Catalog checks alone do not establish hardware compatibility.

## Parser fields

Columns and header rows are zero based. Whitespace, Pipe and FixedWidth tables are supported. The last header or separator row can be given in `data_start`. Fixed-width boundaries are character offsets. No custom regular expressions are accepted.

| Collector | Required fields | Optional fields |
| --- | --- | --- |
| lldp, cdp | local_interface, remote_device_id | remote_interface, remote_management_ip, capabilities, platform, chassis_mac |
| mac | mac, interface | vlan, entry_type |
| status | interface, state | speed, duplex |
| vlan | interface, vlan | tagged |
| running, startup | No custom parser | Protected config storage only |

The starter package demonstrates a MAC table with port before VLAN. [Synthetic example](examples/aruba-provision-mac.json) should yield two learned addresses on ports 6 and 7 with VLANs 10 and 20. Model and train declarations are candidate matches until independently tested.
