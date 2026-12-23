// *******************************************************************************
// Copyright (c) 2026 Contributors to the Eclipse Foundation
//
// See the NOTICE file(s) distributed with this work for additional
// information regarding copyright ownership.
//
// This program and the accompanying materials are made available under the
// terms of the Apache License Version 2.0 which is available at
// https://www.apache.org/licenses/LICENSE-2.0
//
// SPDX-License-Identifier: Apache-2.0
// *******************************************************************************

import * as core from '@actions/core';
import * as exec from '@actions/exec';
import * as fs from 'fs';
import { NETRC_PATH, NETRC_ENTRY_REGEX, EXPORTED_ENV_VARS } from './common.js';

async function cleanupNetrc() {
  core.startGroup('Cleanup qnx.com entry from .netrc');
  try {
    const netrcPath = NETRC_PATH;
    if (!fs.existsSync(netrcPath)) {
      core.info('.netrc does not exist, nothing to clean up.');
      return;
    }

    const original = fs.readFileSync(netrcPath, 'utf8');
    const cleaned = original.replace(NETRC_ENTRY_REGEX, '');

    if (cleaned === original) {
      core.info('No qnx.com entry found in .netrc, nothing to remove.');
    } else {
      fs.writeFileSync(netrcPath, cleaned);
      core.info('Removed qnx.com entry from .netrc.');
      await exec.exec('ls', ['-l', NETRC_PATH]);
    }
  } catch (error) {
    core.warning(`Failed to clean up .netrc: ${error.message}`);
  } finally {
    core.endGroup();
  }
}

async function cleanupQnxLicense() {
  core.startGroup('Cleanup QNX license');
  try {
    const licenseDirAbsPath = core.getState('licenseDir');
    if (!licenseDirAbsPath) return;

    core.info(`Removing QNX license directory: ${licenseDirAbsPath}`);

    if (!fs.existsSync(licenseDirAbsPath)) {
      core.info(`QNX license directory does not exist, nothing to remove: ${licenseDirAbsPath}`);
      return;
    }

    try {
      fs.rmSync(licenseDirAbsPath, { recursive: true, force: true });
      core.info(`Successfully removed: ${licenseDirAbsPath}`);
    } catch (e) {
      // If direct removal fails (e.g. root-owned files), retry with sudo
      core.info(`Direct removal failed (${e.message}), retrying with sudo...`);
      try {
        await exec.exec('sudo', ['rm', '-rf', licenseDirAbsPath]);
        core.info(`Successfully removed with sudo: ${licenseDirAbsPath}`);
      } catch (sudoError) {
        core.warning(`Failed to remove QNX license directory ${licenseDirAbsPath}: ${sudoError.message}`);
      }
    }
  } catch (error) {
    // Post actions must not cause the job to fail
    core.warning(`QNX license cleanup failed: ${error.message}`);
  } finally {
    core.endGroup();
  }
}

async function cleanupEnvVars() {
  core.startGroup('Unset environment variables set by setup-qnx-sdp');
  try {
    const vars = EXPORTED_ENV_VARS;
    for (const name of vars) {
      if (core.getState(`exported_${name}`) !== 'true') continue;

      // Remove from the current process so this post-action no longer sees them
      delete process.env[name];
      // Write an empty value to GITHUB_ENV so subsequent post-actions of other
      // actions in the workflow also no longer see them
      // GitHub Actions has no mechanism to truly delete an env var from GITHUB_ENV;
      // setting to empty string is the best available approximation.
      core.exportVariable(name, '');
    }
  } finally {
    core.endGroup();
  }
}

async function run() {
  await cleanupEnvVars();
  await cleanupQnxLicense();
  // License-only callers may have configured their own .netrc entries.
  if (core.getState('netrcConfigured') === 'true') {
    await cleanupNetrc();
  }
}

run();
