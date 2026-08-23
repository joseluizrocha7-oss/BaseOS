'use strict';

function health() {
  return {
    ok: true,
    service: 'baseos-app-node',
  };
}

if (require.main === module) {
  process.stdout.write(JSON.stringify(health()) + '\n');
}

module.exports = { health };

