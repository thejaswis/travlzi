#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { TravlziStack } from '../lib/travlzi-stack';

const app = new cdk.App();

new TravlziStack(app, 'TravlziPlannerApiStack', {
  env: {
    account: process.env.CDK_DEFAULT_ACCOUNT,
    region: process.env.CDK_DEFAULT_REGION ?? 'ap-south-1',
  },
  description: 'Server-side itinerary API for the Travlzi static website.',
});
