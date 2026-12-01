const fs = require("node:fs");

const TOTAL = process.argv[2] === "full"
    ? 2 ** 32
    : Number(process.argv[2] || 1000);

if (!Number.isSafeInteger(TOTAL) || TOTAL < 1 || TOTAL > 2 ** 32) {
    throw new Error("Invalid IP count");
}

const CHUNK = 256 * 1024;
const buffer = Buffer.alloc(CHUNK * 4);

function gcd(a, b) {
    while (b !== 0) {
        [a, b] = [b, a % b];
    }
    return a;
}

let multiplier = 65537;

while (gcd(multiplier, TOTAL) !== 1) {
    multiplier += 2;
}

const fd = fs.openSync("ips.bin", "w");
const startTime = Date.now();

try {
    for (let start = 0; start < TOTAL; start += CHUNK) {
        const count = Math.min(CHUNK, TOTAL - start);

        for (let i = 0; i < count; i++) {
            const ip = ((start + i) * multiplier + 17) % TOTAL;

            buffer.writeUInt32BE(ip, i * 4);
        }

        let written = 0;

        while (written < count * 4) {
            written += fs.writeSync(
                fd,
                buffer,
                written,
                count * 4 - written
            );
        }

        const progress = ((start + count) / TOTAL * 100).toFixed(2);

        process.stdout.write(`\rGenerating: ${progress}%`);
    }
} finally {
    fs.closeSync(fd);
}

console.log("\nGeneration completed!");
console.log("Total IPs:", TOTAL);
console.log("File size:", TOTAL * 4, "bytes");
console.log("Time:", (Date.now() - startTime) / 1000, "seconds");
