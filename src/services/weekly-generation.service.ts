import fs from "fs";

import { Post }
    from "../types/post";

import {
    POSTS_PER_WEEK,
    ACCOUNT_LIMITS
} from "../config/constants";

import { ChatManagerService }
    from "./chat-manager.service";

import { PostGeneratorService }
    from "../post-generator/post-generator.service";

import { ImageGeneratorService }
    from "../image-generator/image-generator.service";

import { FileService }
    from "../storage/file.service";

import { ChatGPTService }
    from "../chatgpt/chatgpt.service";

export class WeeklyGenerationService {
    constructor(
        private chatManager:
            ChatManagerService
    ) { }

    private getTotalLimit() {
        return ACCOUNT_LIMITS.reduce(
            (
                total,
                limit
            ) =>
                total + limit,
            0
        );
    }

    private getAccountForPost(
        postNo: number
    ) {
        let total =
            0;

        for (
            let i = 0;
            i < ACCOUNT_LIMITS.length;
            i++
        ) {
            total +=
                ACCOUNT_LIMITS[i];

            if (
                postNo <= total
            ) {
                return i + 1;
            }
        }

        throw new Error(
            `No account found for post ${postNo}. Check ACCOUNT_LIMITS.`
        );
    }

    private getFirstPostForAccount(
        account: number
    ) {
        let firstPost =
            1;

        for (
            let i = 0;
            i < account - 1;
            i++
        ) {
            firstPost +=
                ACCOUNT_LIMITS[i];
        }

        return firstPost;
    }

    private hasValidImage(
        post: Post | undefined
    ) {
        if (
            !post ||
            !post.imagePath
        ) {
            return false;
        }

        return fs.existsSync(
            post.imagePath
        );
    }

    private isValidChatUrl(
        url: string
    ) {
        return url.includes(
            "/c/"
        );
    }

    private shouldInitializeStyle(
        account: number,
        currentPostNo: number,
        posts: Post[],
        openedUrl: string
    ) {
        const firstPostNo =
            this.getFirstPostForAccount(
                account
            );

        const firstPost =
            posts[
                firstPostNo - 1
            ];

        if (
            !this.isValidChatUrl(
                openedUrl
            )
        ) {
            return true;
        }

        if (
            currentPostNo !==
            firstPostNo
        ) {
            return false;
        }

        if (
            firstPost &&
            (
                firstPost.content ||
                firstPost.imagePath
            )
        ) {
            return false;
        }

        return true;
    }

    private validateLimits() {
        const totalLimit =
            this.getTotalLimit();

        if (
            totalLimit < POSTS_PER_WEEK
        ) {
            throw new Error(
                `ACCOUNT_LIMITS total is ${totalLimit}, but POSTS_PER_WEEK is ${POSTS_PER_WEEK}. Add more account capacity.`
            );
        }
    }

    async generateWeek() {
        this.validateLimits();

        const fileService =
            new FileService();

        let posts: Post[] =
            [];

        try {
            posts =
                await fileService
                    .loadPosts();
        }
        catch {
            posts =
                [];
        }

        if (
            !Array.isArray(
                posts
            )
        ) {
            posts =
                [];
        }

        posts =
            posts.slice(
                0,
                POSTS_PER_WEEK
            );

        let activeAccount:
            number | null =
            null;

        let gpt:
            ChatGPTService | null =
            null;

        let postGenerator:
            PostGeneratorService | null =
            null;

        let imageGenerator:
            ImageGeneratorService | null =
            null;

        const saveLatestUrl =
            async () => {
                if (
                    !activeAccount ||
                    !gpt
                ) {
                    return;
                }

                const latestUrl =
                    await gpt
                        .getCurrentChatUrl()
                        .catch(
                            () => ""
                        );

                if (
                    this.isValidChatUrl(
                        latestUrl
                    )
                ) {
                    this.chatManager
                        .saveChatUrl(
                            activeAccount,
                            latestUrl
                        );
                }
            };

        const closeActiveAccount =
            async () => {
                await saveLatestUrl()
                    .catch(
                        () => { }
                    );

                await this.chatManager
                    .close()
                    .catch(
                        () => { }
                    );

                activeAccount =
                    null;

                gpt =
                    null;

                postGenerator =
                    null;

                imageGenerator =
                    null;
            };

        const openAccount =
            async (
                account: number,
                currentPostNo: number
            ) => {
                if (
                    activeAccount === account &&
                    gpt &&
                    postGenerator &&
                    imageGenerator
                ) {
                    return;
                }

                await closeActiveAccount();

                console.log(
                    `Starting Account ${account}`
                );

                try {
                    await this
                        .chatManager
                        .start(
                            account
                        );

                    gpt =
                        this
                            .chatManager
                            .getGPT();

                    activeAccount =
                        account;

                    let openedUrl =
                        gpt
                            .getPage()
                            .url();

                    if (
                        openedUrl.includes(
                            "/share/"
                        )
                    ) {
                        console.log(
                            "Share URL detected. Creating editable chat instead."
                        );

                        this.chatManager
                            .saveChatUrl(
                                account,
                                ""
                            );

                        await gpt
                            .createNewChat();

                        openedUrl =
                            gpt
                                .getPage()
                                .url();
                    }

                    const needStyle =
                        this.shouldInitializeStyle(
                            account,
                            currentPostNo,
                            posts,
                            openedUrl
                        );

                    if (
                        needStyle
                    ) {
                        console.log(
                            `Initializing style for Account ${account}...`
                        );

                        try {
                            await this.chatManager
                                .initializeStyle(
                                    account,
                                    "assets/style.jfif"
                                );
                        }
                        catch (error) {
                            console.error(
                                "Style initialization failed."
                            );

                            throw error;
                        }
                    }
                    else {
                        console.log(
                            `Skipping style initialization for Account ${account}.`
                        );
                    }

                    const url =
                        await gpt
                            .getCurrentChatUrl()
                            .catch(
                                () => ""
                            );

                    console.log(
                        "Conversation URL:",
                        url
                    );

                    if (
                        this.isValidChatUrl(
                            url
                        )
                    ) {
                        this.chatManager
                            .saveChatUrl(
                                account,
                                url
                            );
                    }

                    postGenerator =
                        new PostGeneratorService(
                            gpt
                        );

                    imageGenerator =
                        new ImageGeneratorService(
                            gpt
                        );
                }
                catch (error) {
                    await closeActiveAccount();

                    throw error;
                }
            };

        try {
            for (
                let postNo = 1;
                postNo <= POSTS_PER_WEEK;
                postNo++
            ) {
                const index =
                    postNo - 1;

                const account =
                    this.getAccountForPost(
                        postNo
                    );

                let post =
                    posts[index];

                if (
                    this.hasValidImage(
                        post
                    )
                ) {
                    console.log(
                        `Post ${postNo} already completed. Skipping.`
                    );

                    continue;
                }

                await openAccount(
                    account,
                    postNo
                );

                if (
                    !post ||
                    !post.content
                ) {
                    console.log(
                        `Generating post ${postNo}/${POSTS_PER_WEEK}`
                    );

                    post =
                        await postGenerator!
                            .generatePost();

                    console.log(
                        "Post generated."
                    );

                    post.status =
                        "post-generated";

                    posts[index] =
                        post;

                    await fileService
                        .savePosts(
                            posts
                        );

                    console.log(
                        `Post ${postNo} text saved.`
                    );
                }
                else {
                    console.log(
                        `Post ${postNo} text already exists. Generating image only.`
                    );
                }

                if (
                    !this.hasValidImage(
                        post
                    )
                ) {
                    const imagePrompt =
                        `
For the following LinkedIn post, generate ONE professional image.

The image should:
- image size should be portrait, 4:5 aspect ratio
- perfectly represent the post
- be suitable for LinkedIn
- use the uploaded reference image style
- be modern
- be professional
-- do not include hashtags in imgaes, write less text like professional linkedin post
Post:
${post.content}

`;

                    try {
                        const imagePath =
                            await imageGenerator!
                                .generateImage(
                                    imagePrompt,
                                    `post-${postNo}`
                                );

                        post.imagePath =
                            imagePath;

                        post.status =
                            "image-generated";

                        posts[index] =
                            post;

                        await fileService
                            .savePosts(
                                posts
                            );

                        console.log(
                            `Image saved: ${imagePath}`
                        );
                    }
                    catch (error) {
                        console.error(
                            `Image generation failed for post ${postNo}`
                        );

                        console.error(
                            error
                        );

                        post.status =
                            "post-generated";

                        posts[index] =
                            post;

                        await fileService
                            .savePosts(
                                posts
                            );

                        throw error;
                    }
                }

                await saveLatestUrl();

                console.log(
                    `Post ${postNo} completed`
                );

                await gpt!
                    .getPage()
                    .waitForTimeout(
                        5000
                    );
            }
        }
        finally {
            await closeActiveAccount();
        }

        console.log(
            "Generated posts:"
        );

        console.log(
            JSON.stringify(
                posts,
                null,
                2
            )
        );

        return posts;
    }
}