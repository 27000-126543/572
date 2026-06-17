import type {
  User,
  Project,
  SceneNode,
  TopologyRelation,
  Annotation3D,
  AnnotationReply,
  VersionSnapshot,
  AsyncTask,
  SceneNodeType,
  AnnotationType,
  AnnotationPriority,
  AsyncTaskType,
} from '../types';

export function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 10)}`;
}

const AVATAR_COLORS = [
  '#ef4444', '#f97316', '#f59e0b', '#eab308',
  '#84cc16', '#22c55e', '#10b981', '#14b8a6',
  '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
  '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
  '#f43f5e',
];

const ADMIN_NAMES = ['张伟', '李娜'];
const DESIGNER_NAMES = ['王强', '刘洋', '陈静'];
const REVIEWER_NAMES = ['赵磊', '周敏'];
const GUEST_NAMES = ['孙芳'];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomRange(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomFloat(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function createEmail(name: string): string {
  const pinyinMap: Record<string, string> = {
    '张': 'zhang', '伟': 'wei', '李': 'li', '娜': 'na',
    '王': 'wang', '强': 'qiang', '刘': 'liu', '洋': 'yang',
    '陈': 'chen', '静': 'jing', '赵': 'zhao', '磊': 'lei',
    '周': 'zhou', '敏': 'min', '孙': 'sun', '芳': 'fang',
  };
  let email = '';
  for (const char of name) {
    email += pinyinMap[char] || char.toLowerCase();
  }
  return `${email}@industrial3d.com`;
}

export function generateUsers(): User[] {
  const users: User[] = [];
  const now = new Date();

  ADMIN_NAMES.forEach((name, i) => {
    users.push({
      id: generateId(),
      name,
      email: createEmail(name),
      avatar: name.charAt(0),
      role: 'admin',
      color: AVATAR_COLORS[i * 3 % AVATAR_COLORS.length],
      online: i === 0,
      lastActive: now,
    });
  });

  DESIGNER_NAMES.forEach((name, i) => {
    users.push({
      id: generateId(),
      name,
      email: createEmail(name),
      avatar: name.charAt(0),
      role: 'designer',
      color: AVATAR_COLORS[(i + 2) * 4 % AVATAR_COLORS.length],
      online: i < 2,
      lastActive: now,
    });
  });

  REVIEWER_NAMES.forEach((name, i) => {
    users.push({
      id: generateId(),
      name,
      email: createEmail(name),
      avatar: name.charAt(0),
      role: 'reviewer',
      color: AVATAR_COLORS[(i + 5) * 2 % AVATAR_COLORS.length],
      online: false,
      lastActive: new Date(now.getTime() - randomRange(1, 5) * 3600000),
    });
  });

  GUEST_NAMES.forEach((name) => {
    users.push({
      id: generateId(),
      name,
      email: createEmail(name),
      avatar: name.charAt(0),
      role: 'guest',
      color: AVATAR_COLORS[10],
      online: false,
      lastActive: new Date(now.getTime() - randomRange(1, 10) * 86400000),
    });
  });

  return users;
}

const PROJECT_DATA = [
  { name: '新能源汽车底盘总成', desc: '包含前后悬架、转向系统、制动系统的一体化底盘结构设计', status: 'active' as const },
  { name: '航空发动机涡轮叶片', desc: '高性能航空发动机高温合金涡轮叶片的气动与结构设计', status: 'reviewing' as const },
  { name: '工业机器人关节模组', desc: '六轴协作机器人高精度减速器与伺服电机一体化模组', status: 'active' as const },
  { name: '风电齿轮箱传动系统', desc: '兆瓦级风力发电机组增速齿轮箱的多级传动设计', status: 'published' as const },
  { name: '精密注塑模具型腔', desc: '高精度光学镜头模具的型腔与冷却系统设计', status: 'draft' as const },
];

const PROJECT_THUMBNAILS = [
  'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=400&h=300&fit=crop',
  'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=400&h=300&fit=crop',
  'https://images.unsplash.com/photo-1565043666747-69f6646db940?w=400&h=300&fit=crop',
  'https://images.unsplash.com/photo-1474552226712-ac0f0961a954?w=400&h=300&fit=crop',
  'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=400&h=300&fit=crop',
];

export function generateProjects(users: User[]): Project[] {
  const projects: Project[] = [];
  const admins = users.filter(u => u.role === 'admin');
  const designers = users.filter(u => u.role === 'designer');
  const reviewers = users.filter(u => u.role === 'reviewer');

  PROJECT_DATA.forEach((data, i) => {
    const now = new Date();
    const createdAt = new Date(now.getTime() - randomRange(10, 60) * 86400000);
    const owner = i < 2 ? admins[i % admins.length] : pickRandom([...admins, ...designers]);
    const memberPool = [...admins, ...designers, ...reviewers];
    const memberCount = randomRange(4, 6);
    const members = new Set<string>([owner.id]);
    while (members.size < memberCount) {
      members.add(pickRandom(memberPool).id);
    }

    projects.push({
      id: generateId(),
      name: data.name,
      description: data.desc,
      thumbnail: PROJECT_THUMBNAILS[i % PROJECT_THUMBNAILS.length],
      status: data.status,
      createdAt,
      updatedAt: new Date(createdAt.getTime() + randomRange(1, 20) * 86400000),
      ownerId: owner.id,
      memberIds: Array.from(members),
      stats: {
        sceneCount: randomRange(6, 8),
        annotationCount: randomRange(15, 40),
        versionCount: 8,
      },
    });
  });

  return projects;
}

const SCENE_NAMES: Record<SceneNodeType, string[]> = {
  assembly: ['底盘主装配体', '悬架总成', '传动系统组件', '转向机构装配', '制动模块', '核心模组装配'],
  part: ['转向节铸件', '控制臂钣金件', '减震器', '螺旋弹簧', '轮毂轴承', '制动盘', '刹车片', '拉杆球头'],
  drawing: ['装配爆炸图', '关键尺寸图', '公差配合图', '材料明细表', '焊接工艺图'],
  reference: ['客户需求文档', '行业标准参考', '竞品分析数据', '材料参数手册'],
};

export function generateSceneNodes(projectId: string): SceneNode[] {
  const nodes: SceneNode[] = [];
  const nodeCount = randomRange(6, 8);
  const types: SceneNodeType[] = ['assembly', 'part', 'drawing', 'reference'];
  const now = new Date();

  const assemblyCount = Math.max(1, Math.floor(nodeCount * 0.3));
  const partCount = Math.max(1, Math.floor(nodeCount * 0.4));
  const drawingCount = Math.max(1, Math.floor(nodeCount * 0.15));
  const referenceCount = Math.max(0, nodeCount - assemblyCount - partCount - drawingCount);

  const nodeTypeList: SceneNodeType[] = [
    ...Array(assemblyCount).fill('assembly'),
    ...Array(partCount).fill('part'),
    ...Array(drawingCount).fill('drawing'),
    ...Array(referenceCount).fill('reference'),
  ];

  const usedNames: Record<SceneNodeType, Set<string>> = {
    assembly: new Set(),
    part: new Set(),
    drawing: new Set(),
    reference: new Set(),
  };

  const assemblyIds: string[] = [];
  let xCursor = 80;
  let yCursor = 60;

  nodeTypeList.forEach((type, idx) => {
    const namePool = SCENE_NAMES[type].filter(n => !usedNames[type].has(n));
    const name = namePool.length > 0 ? namePool[0] : `${type}_${idx + 1}`;
    usedNames[type].add(name);

    const id = generateId();
    const parentId = type === 'assembly' ? null : (assemblyIds.length > 0 ? pickRandom(assemblyIds) : null);

    if (idx % 3 === 0) {
      xCursor = 80;
      yCursor += 140;
    } else {
      xCursor += 240;
    }

    const node: SceneNode = {
      id,
      projectId,
      name,
      type,
      parentId,
      childIds: [],
      position: { x: xCursor, y: yCursor },
      modelUrl: type === 'assembly' || type === 'part' ? `/models/${id}.glb` : undefined,
      properties: {
        材质: type === 'part' ? pickRandom(['铝合金6061', '合金钢42CrMo', '不锈钢304', '铸铁HT250']) : '复合材料',
        质量_kg: randomFloat(0.5, 120),
        版本: `v${randomRange(0, 2)}.${randomRange(0, 9)}.${randomRange(0, 9)}`,
        ...(type === 'part' && { 加工工艺: pickRandom(['CNC铣削', '精密铸造', '冲压成型', '锻造']) }),
      },
      lastEditorId: null,
      lastEditTime: new Date(now.getTime() - randomRange(0, 20) * 86400000),
      isLocked: idx % 5 === 0,
      lockedBy: null,
      published: idx % 2 === 0,
    };

    nodes.push(node);

    if (type === 'assembly') {
      assemblyIds.push(id);
    }

    if (parentId) {
      const parent = nodes.find(n => n.id === parentId);
      if (parent) {
        parent.childIds.push(id);
      }
    }
  });

  return nodes;
}

export function generateTopologyRelations(nodes: SceneNode[]): TopologyRelation[] {
  const relations: TopologyRelation[] = [];

  nodes.forEach(node => {
    if (node.parentId) {
      relations.push({
        id: generateId(),
        sourceId: node.parentId,
        targetId: node.id,
        type: 'contains',
        label: '包含',
      });
    }
  });

  const assemblies = nodes.filter(n => n.type === 'assembly');
  if (assemblies.length >= 2) {
    relations.push({
      id: generateId(),
      sourceId: assemblies[0].id,
      targetId: assemblies[1].id,
      type: 'reference',
      label: '参考尺寸',
    });
  }

  const parts = nodes.filter(n => n.type === 'part');
  if (parts.length >= 2) {
    relations.push({
      id: generateId(),
      sourceId: parts[0].id,
      targetId: parts[1].id,
      type: 'dependency',
      label: '装配依赖',
    });
  }

  return relations;
}

const ANNOTATION_CONTENTS: Record<AnnotationType, string[]> = {
  arrow: ['此处壁厚需要增加2mm', '建议优化过渡圆角', '注意装配干涉检查', '表面粗糙度需要提升', '加强筋位置偏移'],
  text: ['客户要求修改此处外观', '符合GB/T 1804-m标准', '待CAE仿真验证', '已通过结构评审', '需要与供应商确认'],
  area: ['此区域应力集中风险', '焊接工艺范围', '表面处理区域', '密封面要求', '散热片区域'],
  dimension: ['孔位直径φ8.2H7', '同轴度要求φ0.02', '垂直度公差0.05', '中心距50±0.1', '平面度0.03/100'],
  comment: ['整体设计方案可行', '建议优化减重孔布局', '材料可选碳纤维', '考虑MRO维护便利性', '已纳入变更流程'],
};

export function generateAnnotations(sceneId: string, users: User[]): Annotation3D[] {
  const annotations: Annotation3D[] = [];
  const count = randomRange(3, 5);
  const annoTypes: AnnotationType[] = ['arrow', 'text', 'area', 'dimension', 'comment'];
  const priorities: AnnotationPriority[] = ['low', 'medium', 'high', 'critical'];
  const now = new Date();
  const designers = users.filter(u => u.role === 'designer' || u.role === 'admin');
  const reviewers = users.filter(u => u.role === 'reviewer' || u.role === 'admin');

  for (let i = 0; i < count; i++) {
    const type = pickRandom(annoTypes);
    const contentPool = ANNOTATION_CONTENTS[type];
    const author = pickRandom(designers);
    const resolved = Math.random() > 0.4;
    const replies: AnnotationReply[] = [];

    const replyCount = randomRange(0, 3);
    for (let j = 0; j < replyCount; j++) {
      const replyAuthor = pickRandom([...designers, ...reviewers]);
      replies.push({
        id: generateId(),
        authorId: replyAuthor.id,
        content: pickRandom(['已收到，马上修改', '这个建议很好，采纳', '需要再讨论一下方案', '已更新模型，请复查', '同意此意见']),
        mentions: j === 0 ? [] : [pickRandom(users).id],
        createdAt: new Date(now.getTime() - (replyCount - j) * 3600000),
      });
    }

    annotations.push({
      id: generateId(),
      sceneId,
      authorId: author.id,
      type,
      position: {
        x: randomFloat(-5, 5),
        y: randomFloat(-2, 4),
        z: randomFloat(-3, 3),
      },
      targetPosition: type === 'arrow' || type === 'dimension' ? {
        x: randomFloat(-5, 5),
        y: randomFloat(-2, 4),
        z: randomFloat(-3, 3),
      } : undefined,
      content: pickRandom(contentPool),
      color: author.color,
      priority: pickRandom(priorities),
      resolved,
      resolvedBy: resolved ? pickRandom(reviewers).id : undefined,
      createdAt: new Date(now.getTime() - randomRange(1, 15) * 86400000),
      replies,
    });
  }

  return annotations;
}

function bumpVersion(version: string, level: 'major' | 'minor' | 'patch'): string {
  const match = version.match(/v(\d+)\.(\d+)\.(\d+)/);
  if (!match) return 'v0.1.0';
  let [, major, minor, patch] = match.map(Number);
  if (level === 'major') { major++; minor = 0; patch = 0; }
  else if (level === 'minor') { minor++; patch = 0; }
  else { patch++; }
  return `v${major}.${minor}.${patch}`;
}

const SNAPSHOT_NAMES_AUTO = [
  '系统自动快照 - 凌晨维护',
  '系统自动快照 - 午间同步',
  '系统自动快照 - 设计评审前',
  '系统自动快照 - 日常备份',
];

const SNAPSHOT_NAMES_MANUAL = [
  '初版设计评审基准',
  '结构优化方案冻结',
  'CAE仿真验证通过',
  '客户需求变更记录',
  '量产前最终版本',
];

export function generateSnapshots(projectId: string, nodes: SceneNode[], users: User[]): VersionSnapshot[] {
  const snapshots: VersionSnapshot[] = [];
  const now = new Date();
  const designers = users.filter(u => u.role === 'designer' || u.role === 'admin');

  let currentVersion = 'v0.1.0';
  const sceneSnapshotsBase: Record<string, SceneNode> = {};
  nodes.forEach(node => {
    sceneSnapshotsBase[node.id] = { ...node };
  });

  for (let i = 0; i < 8; i++) {
    const isAuto = i % 2 === 1;
    const level: 'major' | 'minor' | 'patch' = i % 3 === 0 ? 'minor' : 'patch';
    if (i > 0) currentVersion = bumpVersion(currentVersion, level);
    if (i === 4) currentVersion = bumpVersion(currentVersion, 'major');

    const snapshotDate = new Date(now.getTime() - (7 - i) * randomRange(1, 3) * 86400000);
    const namePool = isAuto ? SNAPSHOT_NAMES_AUTO : SNAPSHOT_NAMES_MANUAL;
    const createdBy = pickRandom(designers);

    const modifiedNodes: Record<string, SceneNode> = {};
    const modifyCount = randomRange(1, 3);
    const nodeKeys = Object.keys(sceneSnapshotsBase);
    for (let j = 0; j < modifyCount && j < nodeKeys.length; j++) {
      const key = pickRandom(nodeKeys);
      const node = sceneSnapshotsBase[key];
      modifiedNodes[key] = {
        ...node,
        properties: {
          ...node.properties,
          版本: currentVersion,
          修改次数: (Number(node.properties.修改次数) || 0) + 1,
        },
      };
    }

    const totalSceneShots = { ...sceneSnapshotsBase, ...modifiedNodes };
    Object.keys(modifiedNodes).forEach(k => {
      sceneSnapshotsBase[k] = modifiedNodes[k];
    });

    snapshots.push({
      id: generateId(),
      projectId,
      version: currentVersion,
      name: `${isAuto ? namePool[i % namePool.length] : namePool[Math.floor(i / 2) % namePool.length]}`,
      description: isAuto
        ? `系统于 ${snapshotDate.toLocaleString()} 自动创建的版本快照，包含 ${nodeKeys.length} 个场景节点`
        : `${pickRandom(['设计迭代', '功能完善', '评审通过', '优化调整', '问题修复'])} - 共 ${modifyCount} 处变更`,
      isAuto,
      createdBy: createdBy.id,
      createdAt: snapshotDate,
      sceneSnapshots: totalSceneShots,
      annotationSnapshot: {},
      stats: {
        changes: modifyCount,
        annotationsAdded: randomRange(0, 5),
        annotationsResolved: randomRange(0, 3),
      },
      thumbnail: PROJECT_THUMBNAILS[i % PROJECT_THUMBNAILS.length],
    });
  }

  return snapshots;
}

const TASK_CONFIGS: Record<AsyncTaskType, { names: string[]; payload: Record<string, any> }> = {
  format_convert: {
    names: ['STEP转GLB格式', 'IGES导出', 'OBJ轻量化转换', '3MF格式输出'],
    payload: { sourceFormat: 'STEP', targetFormat: 'GLB', quality: 'high' },
  },
  render: {
    names: ['产品渲染图生成', '光照烘焙计算', 'AO贴图渲染', '全景图导出'],
    payload: { resolution: '4096x2160', samples: 1024, renderer: 'cycles' },
  },
  snapshot: {
    names: ['手动版本快照', '重大节点存档', '评审基准备份'],
    payload: { includeAnnotations: true, compression: 'standard' },
  },
  export: {
    names: ['PDF工程图导出', 'BOM物料清单', '3D打印STL导出', 'WebGL轻量化包'],
    payload: { includeDimensions: true, watermark: true },
  },
};

export function generateTasks(projectId: string): AsyncTask[] {
  const tasks: AsyncTask[] = [];
  const count = randomRange(4, 6);
  const taskTypes: AsyncTaskType[] = ['format_convert', 'render', 'snapshot', 'export'];
  const now = new Date();

  const statuses: Array<AsyncTask['status']> = ['success', 'success', 'success', 'running', 'failed'];

  for (let i = 0; i < count; i++) {
    const type = pickRandom(taskTypes);
    const config = TASK_CONFIGS[type];
    const status = pickRandom(statuses);
    const createdAt = new Date(now.getTime() - (count - i) * randomRange(2, 12) * 3600000);

    let progress = 0;
    let startedAt: Date | undefined;
    let finishedAt: Date | undefined;
    let error: string | undefined;
    let resultUrl: string | undefined;

    if (status !== 'pending') {
      startedAt = new Date(createdAt.getTime() + randomRange(1, 30) * 60000);
      if (status === 'success') {
        progress = 100;
        finishedAt = new Date(startedAt.getTime() + randomRange(5, 45) * 60000);
        resultUrl = `/results/${generateId()}.zip`;
      } else if (status === 'running') {
        progress = randomRange(15, 85);
      } else if (status === 'failed') {
        progress = randomRange(30, 70);
        finishedAt = new Date(startedAt.getTime() + randomRange(5, 25) * 60000);
        error = pickRandom(['源文件格式不支持', '内存不足导致渲染中断', '导出参数配置错误', '网络超时，请重试']);
      }
    }

    tasks.push({
      id: generateId(),
      projectId,
      type,
      name: pickRandom(config.names),
      status,
      progress,
      payload: { ...config.payload, sceneId: `scene_${i}` },
      createdAt,
      startedAt,
      finishedAt,
      error,
      resultUrl,
    });
  }

  return tasks.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}
