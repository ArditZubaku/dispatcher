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

const selected = commands[command];
if (!selected) {
  console.error(`Unknown ECR command: ${command}`);
  process.exit(1);
}

const { action, body, format } = selected();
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
  console.error(text || `Request failed with status ${response.status}`);
  process.exit(1);
}

const result = text ? JSON.parse(text) : {};

if (format === 'password') {
  const token = result.authorizationData?.[0]?.authorizationToken ?? '';
  const decoded = Buffer.from(token, 'base64').toString('utf8');
  console.log(decoded.slice(decoded.indexOf(':') + 1));
} else {
  console.log(JSON.stringify(result, null, 4));
}
