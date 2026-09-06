const r = new RegExp('\\b' + 'or' + '\\b');
console.log(r.test('hello or world'));
console.log(r.test('normal'));
console.log(r.test(JSON.stringify({username: "' or '1'='1"})));
