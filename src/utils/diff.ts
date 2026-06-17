export interface DiffItem {
  field: string;
  oldValue: any;
  newValue: any;
  changeType: 'added' | 'removed' | 'modified';
}

export function deepDiff(objOld: any, objNew: any, prefix: string = ''): DiffItem[] {
  const diffs: DiffItem[] = [];

  const oldIsObj = objOld !== null && typeof objOld === 'object' && !Array.isArray(objOld);
  const newIsObj = objNew !== null && typeof objNew === 'object' && !Array.isArray(objNew);

  if (oldIsObj && newIsObj) {
    const allKeys = new Set([...Object.keys(objOld), ...Object.keys(objNew)]);
    for (const key of allKeys) {
      const newPrefix = prefix ? `${prefix}.${key}` : key;
      diffs.push(...deepDiff(objOld[key], objNew[key], newPrefix));
    }
  } else if (Array.isArray(objOld) && Array.isArray(objNew)) {
    const maxLen = Math.max(objOld.length, objNew.length);
    for (let i = 0; i < maxLen; i++) {
      const newPrefix = prefix ? `${prefix}[${i}]` : `[${i}]`;
      diffs.push(...deepDiff(objOld[i], objNew[i], newPrefix));
    }
  } else {
    if (objOld === undefined && objNew !== undefined) {
      diffs.push({ field: prefix, oldValue: undefined, newValue: objNew, changeType: 'added' });
    } else if (objNew === undefined && objOld !== undefined) {
      diffs.push({ field: prefix, oldValue: objOld, newValue: undefined, changeType: 'removed' });
    } else if (JSON.stringify(objOld) !== JSON.stringify(objNew)) {
      diffs.push({ field: prefix, oldValue: objOld, newValue: objNew, changeType: 'modified' });
    }
  }

  return diffs;
}
