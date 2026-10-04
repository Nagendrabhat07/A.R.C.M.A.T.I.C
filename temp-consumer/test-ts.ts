import express from 'express';
import { ArcmaticSDK } from '@arcmatic/sdk';

const app = express();
const sdk = new ArcmaticSDK({
    apiKey: "test_key",
    projectId: "test_project"
});

sdk.init(app);
console.log('TS consumer: ArcmaticSDK type =', typeof ArcmaticSDK);
console.log('TS consumer: sdk.trackLogin type =', typeof sdk.trackLogin);
process.exit(0);
