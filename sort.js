const fs = require("node:fs");

const INPUT = "ips.bin";
const OUTPUT = "sorted_ips.bin";

const RANGE = 2 ** 27;
const MAX_IP = 2 ** 32;

const READ_SIZE = 1024 * 1024;
const WRITE_SIZE = 1024 * 1024;

const bitmap = Buffer.alloc(RANGE / 8);
const readBuffer = Buffer.alloc(READ_SIZE);
const writeBuffer = Buffer.alloc(WRITE_SIZE);

const fileSize = fs.statSync(INPUT).size;

if (fileSize % 4 !== 0) {
    throw new Error("Invalid binary file");
}

const input = fs.openSync(INPUT, "r");
const output = fs.openSync(OUTPUT, "w");

let writeOffset = 0;
let totalSorted = 0;

const startTime = Date.now();

function flush() {
    let written = 0;

    while (written < writeOffset) {
        written += fs.writeSync(
            output,
            writeBuffer,
            written,
            writeOffset - written
        );
    }

    writeOffset = 0;
}

try {
    for (let base = 0; base < MAX_IP; base += RANGE) {

        bitmap.fill(0);

        const end = base + RANGE;
        let position = 0;

        // Read the input file in small chunks.
        while (position < fileSize) {

            const wanted = Math.min(
                READ_SIZE,
                fileSize - position
            );

            let bytesRead = 0;

            while (bytesRead < wanted) {
                const n = fs.readSync(
                    input,
                    readBuffer,
                    bytesRead,
                    wanted - bytesRead,
                    position + bytesRead
                );

                if (n === 0) {
                    throw new Error("Unexpected end of file");
                }

                bytesRead += n;
            }

            for (let i = 0; i < bytesRead; i += 4) {

                const ip = readBuffer.readUInt32BE(i);

                if (ip >= base && ip < end) {

                    const index = ip - base;

                    const byteIndex = Math.floor(index / 8);
                    const bitIndex = index % 8;

                    bitmap[byteIndex] |= 1 << bitIndex;
                }
            }

            position += bytesRead;
        }

        // Write IP addresses in ascending order.
        for (let byte = 0; byte < bitmap.length; byte++) {

            if (bitmap[byte] === 0) continue;

            for (let bit = 0; bit < 8; bit++) {

                if (bitmap[byte] & (1 << bit)) {

                    const ip = base + byte * 8 + bit;

                    writeBuffer.writeUInt32BE(ip, writeOffset);

                    writeOffset += 4;
                    totalSorted++;

                    if (writeOffset === WRITE_SIZE) {
                        flush();
                    }
                }
            }
        }

        const progress = (end / MAX_IP * 100).toFixed(2);

        process.stdout.write(`\rSorting: ${progress}%`);
    }

    flush();

} finally {
    fs.closeSync(input);
    fs.closeSync(output);
}

console.log("\nSorting completed!");
console.log("Sorted IPs:", totalSorted);
console.log("Time:", (Date.now() - startTime) / 1000, "seconds");
