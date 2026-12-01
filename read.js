const fs = require("node:fs");

const filename = process.argv[2] || "ips.bin";
const start = Number(process.argv[3] || 0);
const count = Number(process.argv[4] || 10);

const fileSize = fs.statSync(filename).size;
const total = fileSize / 4;

if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(count) ||
    start < 0 ||
    count < 0 ||
    fileSize % 4 !== 0
) {
    throw new Error("Invalid arguments or file");
}

const fd = fs.openSync(filename, "r");
const buffer = Buffer.alloc(4);

console.log("File:", filename);
console.log("Total IPs:", total);
console.log("-------------------------");

try {
    for (let i = start; i < Math.min(start + count, total); i++) {

        const bytesRead = fs.readSync(
            fd,
            buffer,
            0,
            4,
            i * 4
        );

        if (bytesRead !== 4) {
            throw new Error("Incomplete IP data");
        }

        const ip = [...buffer].join(".");

        console.log(`${i}: ${ip}`);
    }
} finally {
    fs.closeSync(fd);
}
