import "dotenv/config";

import fs from "fs";
import path from "path";

import { ChatGPTService }
    from "../chatgpt/chatgpt.service";

import {
    ACCOUNT_LIMITS,
    ACCOUNT_LOGIN_READY
} from "../config/constants";

const constantsPath =
    path.join(
        process.cwd(),
        "src/config/constants.ts"
    );

function getActiveAccountCount() {
    return ACCOUNT_LIMITS.length;
}

function getReadyList() {
    const activeCount =
        getActiveAccountCount();

    const ready =
        [
            ...ACCOUNT_LOGIN_READY
        ];

    while (
        ready.length <
        activeCount
    ) {
        ready.push(
            false
        );
    }

    return ready;
}

function saveLoginReady(
    ready: boolean[]
) {
    const file =
        fs.readFileSync(
            constantsPath,
            "utf8"
        );

    const newArray =
        `export const ACCOUNT_LOGIN_READY =
  [
${ready
            .map(
                value =>
                    `    ${value}`
            )
            .join(",\n")}
  ];`;

    const updated =
        file.replace(
            /export const ACCOUNT_LOGIN_READY\s*=\s*\[[\s\S]*?\];/,
            newArray
        );

    if (
        updated === file
    ) {
        throw new Error(
            "ACCOUNT_LOGIN_READY not found in constants.ts"
        );
    }

    fs.writeFileSync(
        constantsPath,
        updated
    );
}

async function loginAccounts() {
    console.log(
        "Starting ChatGPT account login setup..."
    );

    const activeCount =
        getActiveAccountCount();

    const ready =
        getReadyList();

    console.log(
        `Active accounts: ${activeCount}`
    );

    for (
        let i = 0;
        i < activeCount;
        i++
    ) {
        const account =
            i + 1;
        const limit =
            ACCOUNT_LIMITS[i];

        if (
            limit <= 0
        ) {
            console.log(
                `Account ${account} has limit ${limit}. Skipping login.`
            );

            continue;
        }
        const isReady =
            ready[i];

        if (
            isReady
        ) {
            console.log(
                `Account ${account} marked as already logged in. Skipping.`
            );

            continue;
        }

        console.log(
            `\n========== ACCOUNT ${account} LOGIN ==========\n`
        );

        console.log(
            `Opening ChatGPT Account ${account} profile...`
        );

        const gpt =
            new ChatGPTService();

        try {
            const profile =
                `./profiles/chatgpt${account}`;

            await gpt.start(
                profile
            );

            console.log(
                `Account ${account} login detected.`
            );

            ready[i] =
                true;

            saveLoginReady(
                ready
            );

            console.log(
                `Account ${account} marked true in constants.ts.`
            );

            console.log(
                `Account ${account} is ready.`
            );
        }
        catch (
        error
        ) {
            console.error(
                `Account ${account} login setup failed.`
            );

            console.error(
                error
            );

            throw error;
        }
        finally {
            await gpt
                .close()
                .catch(
                    () => { }
                );
        }
    }

    console.log(
        "\nAll active ChatGPT accounts are ready."
    );
}

loginAccounts();