const endpoint = process.env.FLOCI_ENDPOINT ?? 'http://localhost:4566';
const [command, ...args] = process.argv.slice(2);

function flag(name) {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
}

function multiFlag(name) {
  const index = args.indexOf(name);
  if (index === -1) {
    return undefined;
  }

  const values = [];
  for (let i = index + 1; i < args.length && !args[i].startsWith('--'); i++) {
    values.push(args[i]);
  }
  return values;
}

async function request(action, body) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'content-type': 'application/x-amz-json-1.1',
      'x-amz-target': `AmazonEC2ContainerRegistry_V20150921.${action}`,
    },
    body: JSON.stringify(body),
  });
  const text = await response.text();

  if (!response.ok) {
    throw new Error(text || `Request failed with status ${response.status}`);
  }

  return text ? JSON.parse(text) : {};
}

function parseTimestamp(value) {
  if (typeof value === 'number') {
    return value;
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

async function pruneImages() {
  const repositoryName = flag('--repository-name');
  const keep = Number.parseInt(flag('--keep') ?? '3', 10);

  if (!repositoryName) {
    throw new Error('Missing --repository-name');
  }
  if (!Number.isInteger(keep) || keep < 0) {
    throw new Error('Invalid --keep value');
  }

  const { imageDetails = [] } = await request('DescribeImages', { repositoryName });

  const images = new Map();
  for (const detail of imageDetails) {
    const current = images.get(detail.imageDigest) ?? {
      digest: detail.imageDigest,
      pushedAt: 0,
    };
    current.pushedAt = Math.max(current.pushedAt, parseTimestamp(detail.imagePushedAt));
    images.set(detail.imageDigest, current);
  }

  const stale = [...images.values()]
    .sort((a, b) => b.pushedAt - a.pushedAt)
    .slice(keep)
    .map(({ digest }) => ({ imageDigest: digest }));

  if (stale.length === 0) {
    return { repositoryName, deletedImageDigests: [], failures: [] };
  }

  const deletedImageDigests = [];
  const failures = [];
  for (let i = 0; i < stale.length; i += 100) {
    const result = await request('BatchDeleteImage', {
      repositoryName,
      imageIds: stale.slice(i, i + 100),
    });
    deletedImageDigests.push(...(result.imageIds ?? []).map(({ imageDigest }) => imageDigest));
    failures.push(...(result.failures ?? []));
  }

  return { repositoryName, deletedImageDigests, failures };
}

const commands = {
  'describe-repositories': () => {
    const repositoryNames = multiFlag('--repository-names');
    return {
      action: 'DescribeRepositories',
      body: repositoryNames ? { repositoryNames } : {},
    };
  },
  'create-repository': () => ({
    action: 'CreateRepository',
    body: { repositoryName: flag('--repository-name') },
  }),
  'delete-repository': () => ({
    action: 'DeleteRepository',
    body: {
      repositoryName: flag('--repository-name'),
      force: args.includes('--force'),
    },
  }),
  'list-images': () => ({
    action: 'ListImages',
    body: { repositoryName: flag('--repository-name') },
  }),
  'get-login-password': () => ({
    action: 'GetAuthorizationToken',
    body: {},
    format: 'password',
  }),
};

try {
  if (command === 'prune-images') {
    const result = await pruneImages();
    console.log(JSON.stringify(result, null, 4));
    if (result.failures.length > 0) {
      process.exit(1);
    }
  } else {
    const selected = commands[command];
    if (!selected) {
      console.error(`Unknown ECR command: ${command}`);
      process.exit(1);
    }

    const { action, body, format } = selected();
    const result = await request(action, body);

    if (format === 'password') {
      const token = result.authorizationData?.[0]?.authorizationToken ?? '';
      const decoded = Buffer.from(token, 'base64').toString('utf8');
      console.log(decoded.slice(decoded.indexOf(':') + 1));
    } else {
      console.log(JSON.stringify(result, null, 4));
    }
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
