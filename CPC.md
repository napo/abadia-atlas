# Direct CPC decoder

The only external content input to the build is the authorised disk identified by SHA256SUMS. The prebuilt viewer works without that disk. The decoder in tools/cpc.py is Python standard library code. It reads data, without executing the original machine code. The geometry build still uses the dependencies in INSTRUCTION.md.

The decoder reconstructs the banks used by the pinned disk. The ground floor index has a 16-byte stride. The upper floors share rows split into two halves. These tables generate the same 45 by 16 padded grid as the older build. The placement data gives a block type, position, two counters and optional height. The decoder resolves the type directory and expands palette references, repeats, pen movement, reflection and calls before any viewport clipping. The output is a sequence of numeric tile observations. Empty records keep their screen IDs.

This implementation targets one verified disk layout. It does not claim general support for other editions. The hash guard prevents silent interpretation of unfamiliar inputs. For regression checks run python3 tests/cpc.py after building. The frozen signatures cover the entire trace and three JSON tables. The viewport and routing checks use separate affine and footprint tests. These check the documented models rather than execution of another implementation.

## Historical provenance

Prior releases used [ibaca/la-abadia-del-crimen at 0ff7824](https://github.com/ibaca/la-abadia-del-crimen/tree/0ff782451ff2ee513b7195d647ab95d69868ec66) as a reference and as a build input. This release retains regression hashes and previous calibration data. The replacement is not claimed to be a clean-room development. Neither the old interpreter nor its generated harnesses are needed. See RIGHTS.md before redistributing outputs.
