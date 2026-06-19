const express = require("express");
const fs = require("fs");
const xml2js = require("xml2js");

console.log("THIS IS MY SERVER FILE");

const app = express();
app.use(express.json());

const parser = new xml2js.Parser();

/* CLOUD SIMULATION */
function sendToCloud(invoice) {
    return new Promise((resolve, reject) => {
        const success = Math.random() > 0.5;

        setTimeout(() => {
            if (success) {
                resolve({ status: "sent" });
            } else {
                reject(new Error("Cloud unavailable"));
            }
        }, 1000);
    });
}

/* LOAD XML FILE */
function loadXML() {
    return fs.readFileSync("./legacyData.xml", "utf8");
}

/* HOME ROUTE */
app.get("/", (req, res) => {
    res.send("ANUP SERVER");
});

/* TEST ROUTE */
app.get("/test", (req, res) => {
    console.log("TEST ROUTE HIT");
    res.send("TEST OK");
});

/* NEW DEBUG ROUTE */
app.get("/anup", (req, res) => {
    console.log("ANUP ROUTE HIT");
    res.send("ANUP ROUTE WORKING");
});

/* CUSTOMER SEARCH */
app.get("/local/customer-search", async (req, res) => {
    try {
        const phone = req.query.phone;

        if (!phone) {
            return res.status(400).json({
                status: "error",
                message: "phone is required"
            });
        }

        const xml = loadXML();
        const data = await parser.parseStringPromise(xml);

        const customer = data.ENVELOPE.BODY[0].CUSTOMERDATA[0];

        if (customer.PHONE[0] !== phone) {
            return res.status(404).json({
                status: "not_found"
            });
        }

        res.json({
            status: "success",
            name: customer.NAME[0],
            cardNumber: customer.CARDNUM[0],
            currentPoints: Number(customer.LOYALTYPOINTS[0]),
            tier: customer.TIER[0]
        });

    } catch (err) {
        res.status(500).json({
            status: "error",
            message: err.message
        });
    }
});

/* INVOICE SYNC */
app.post("/local/sync-invoice", async (req, res) => {
    const invoice = req.body;

    try {
        await sendToCloud(invoice);

        res.json({
            status: "synced",
            message: "sent to cloud"
        });

    } catch (err) {
        let queue = [];

        try {
            queue = JSON.parse(fs.readFileSync("./invoiceQueue.json", "utf8"));
        } catch {
            queue = [];
        }

        queue.push(invoice);

        fs.writeFileSync(
            "./invoiceQueue.json",
            JSON.stringify(queue, null, 2)
        );

        res.status(202).json({
            status: "queued",
            message: "cloud failed, saved locally"
        });
    }
});

/* RETRY SYSTEM */
setInterval(async () => {
    try {
        let queue = JSON.parse(
            fs.readFileSync("./invoiceQueue.json", "utf8")
        );

        if (queue.length === 0) return;

        const invoice = queue[0];

        await sendToCloud(invoice);

        queue.shift();

        fs.writeFileSync(
            "./invoiceQueue.json",
            JSON.stringify(queue, null, 2)
        );

        console.log("Retry success: invoice synced");

    } catch {
        console.log("Retry failed...");
    }
}, 10000);

/* START SERVER */
app.listen(3000, () => {
    console.log("Server running on port 3000");
});