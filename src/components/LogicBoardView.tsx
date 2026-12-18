import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { soundEngine } from '../lib/audio';
import { evaluateFormulaAt, generateTruthTable } from '../lib/logicEngine';
import type {
  BinaryOperator,
  GroupStringBox,
  LogicBoardSnapshot,
  LogicOperator,
  LogicStringEdge,
  StickyNoteNode,
} from '../types/app';
import { BottomControlBar } from './BottomControlBar';
import { UnifiedHeader } from './UnifiedHeader';

const OPERATOR_SYMBOLS: Record<LogicOperator, string> = {
  NOT: '¬',
  AND: '∧',
  OR: '∨',
  IMPLIES: '→',
  IFF: '↔',
};

const OPERATOR_NAMES: Record<LogicOperator, string> = {
  NOT: 'Negation (¬)',
  AND: 'Conjunction (∧)',
  OR: 'Disjunction (∨)',
  IMPLIES: 'Conditional (→)',
  IFF: 'Biconditional (↔)',
};

const OPERATOR_BUTTON_STYLES: Record<
  LogicOperator,
  { idle: string; active: string; symbolColor: string }
> = {
  NOT: {
    idle: 'border-rose-400/70 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-500/60 dark:bg-rose-950/75 dark:text-rose-200 dark:hover:bg-rose-900/80',
    active: 'border-amber-200 bg-rose-600 text-white shadow-[0_0_16px_rgba(225,29,72,0.5)]',
    symbolColor: 'text-rose-700 dark:text-rose-300',
  },
  AND: {
    idle: 'border-orange-400/70 bg-orange-50 text-orange-800 hover:bg-orange-100 dark:border-orange-500/60 dark:bg-orange-950/75 dark:text-orange-200 dark:hover:bg-orange-900/80',
    active: 'border-amber-200 bg-orange-600 text-white shadow-[0_0_16px_rgba(234,88,12,0.5)]',
    symbolColor: 'text-orange-700 dark:text-orange-300',
  },
  OR: {
    idle: 'border-emerald-400/70 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/60 dark:bg-emerald-950/75 dark:text-emerald-200 dark:hover:bg-emerald-900/80',
    active: 'border-amber-200 bg-emerald-600 text-white shadow-[0_0_16px_rgba(5,150,105,0.5)]',
    symbolColor: 'text-emerald-700 dark:text-emerald-300',
  },
  IMPLIES: {
    idle: 'border-sky-400/70 bg-sky-50 text-sky-800 hover:bg-sky-100 dark:border-sky-500/60 dark:bg-sky-950/75 dark:text-sky-200 dark:hover:bg-sky-900/80',
    active: 'border-amber-200 bg-sky-600 text-white shadow-[0_0_16px_rgba(2,132,199,0.5)]',
    symbolColor: 'text-sky-700 dark:text-sky-300',
  },
  IFF: {
    idle: 'border-amber-400/70 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-500/60 dark:bg-amber-950/75 dark:text-amber-200 dark:hover:bg-amber-900/80',
    active: 'border-yellow-200 bg-amber-500 text-slate-950 shadow-[0_0_16px_rgba(245,158,11,0.5)]',
    symbolColor: 'text-amber-700 dark:text-amber-300',
  },
};

const PARALLEL_STRING_PALETTE = [
  '#DC2626', // Crimson Yarn
  '#2563EB', // Sapphire Yarn
  '#059669', // Emerald Yarn
  '#9333EA', // Violet Yarn
  '#D97706', // Amber Gold Yarn
  '#0891B2', // Teal Yarn
];

const OPERATOR_BASE_COLOR: Record<BinaryOperator, string> = {
  AND: '#DC2626',
  OR: '#059669',
  IMPLIES: '#2563EB',
  IFF: '#D97706',
};

const PRESET_BOARDS: LogicBoardSnapshot[] = [
  {
    id: 'marco_alibi',
    name: 'Case: Compound Alibi Check (p ∧ q)',
    nodes: [
      {
        id: 'n1',
        symbol: 'p',
        text: 'The attendance sheet was signed before 7:30 AM.',
        truthValue: true,
        x: 72,
        y: 84,
      },
      {
        id: 'n2',
        symbol: 'q',
        text: 'The gate camera recorded an entry before 7:30 AM.',
        truthValue: false,
        x: 420,
        y: 84,
      },
    ],
    edges: [{ id: 'e1', operator: 'AND', sourceId: 'n1', targetId: 'n2' }],
    groups: [],
  },
  {
    id: 'sora_conditional',
    name: 'Case: Conditional Promise Check (p → q)',
    nodes: [
      {
        id: 'n1',
        symbol: 'p',
        text: 'The student passed all four math quizzes.',
        truthValue: true,
        x: 72,
        y: 94,
      },
      {
        id: 'n2',
        symbol: 'q',
        text: 'The student received the bonus certificate.',
        truthValue: false,
        x: 420,
        y: 94,
      },
    ],
    edges: [{ id: 'e1', operator: 'IMPLIES', sourceId: 'n1', targetId: 'n2' }],
    groups: [],
  },
  {
    id: 'lukas_biconditional',
    name: 'Case: Double-Link Condition (p ↔ q)',
    nodes: [
      {
        id: 'n1',
        symbol: 'p',
        text: 'The classroom lights are switched on.',
        truthValue: true,
        x: 72,
        y: 88,
      },
      {
        id: 'n2',
        symbol: 'q',
        text: 'The hallway breaker is active.',
        truthValue: true,
        x: 420,
        y: 88,
      },
    ],
    edges: [{ id: 'e1', operator: 'IFF', sourceId: 'n1', targetId: 'n2' }],
    groups: [],
  },
  {
    id: 'tautology_modus_ponens',
    name: 'Case: Modus Ponens Law (((p → q) ∧ p) → q · Tautology)',
    nodes: [
      {
        id: 'n1',
        symbol: 'p',
        text: 'My phone battery is charged.',
        truthValue: true,
        x: 72,
        y: 88,
      },
      {
        id: 'n2',
        symbol: 'q',
        text: 'My morning alarm rings on time.',
        truthValue: true,
        x: 420,
        y: 88,
      },
    ],
    edges: [{ id: 'e1', operator: 'IMPLIES', sourceId: 'n1', targetId: 'n2' }],
    groups: [],
  },
];

interface LogicBoardViewProps {
  savedBoard?: LogicBoardSnapshot;
  completedModulesCount: number;
  bestPercent: number;
  onSaveBoard: (board: LogicBoardSnapshot) => void;
  onBackToMenu: () => void;
}

function makeUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function LogicBoardView({
  savedBoard,
  completedModulesCount,
  bestPercent,
  onSaveBoard,
  onBackToMenu,
}: LogicBoardViewProps) {
  const [nodes, setNodes] = useState<StickyNoteNode[]>(
    savedBoard?.nodes ?? PRESET_BOARDS[0].nodes
  );
  const [edges, setEdges] = useState<LogicStringEdge[]>(
    savedBoard?.edges ?? PRESET_BOARDS[0].edges
  );
  const [groups, setGroups] = useState<GroupStringBox[]>(savedBoard?.groups ?? []);

  const [activeTool, setActiveTool] = useState<LogicOperator | 'GROUP' | null>(null);
  const [pendingSourceId, setPendingSourceId] = useState<string | null>(null);
  const [groupDraftIds, setGroupDraftIds] = useState<string[]>([]);
  const [groupOperator, setGroupOperator] = useState<BinaryOperator>('AND');
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [customFormulaOverride, setCustomFormulaOverride] = useState<string>('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [bendingEdgeId, setBendingEdgeId] = useState<string | null>(null);

  // Modal States
  const [propModalMode, setPropModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [modalText, setModalText] = useState('');
  const [modalTruth, setModalTruth] = useState(true);
  const [modalNegated, setModalNegated] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  const groupsRef = useRef(groups);
  nodesRef.current = nodes;
  edgesRef.current = edges;
  groupsRef.current = groups;

  const dragStateRef = useRef<{
    nodeId: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const bendDragRef = useRef<{
    edgeId: string;
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  const rafIdRef = useRef<number | null>(null);
  const pendingPointerPosRef = useRef<{ clientX: number; clientY: number } | null>(null);

  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  const persistSnapshot = useCallback(
    (
      nextNodes: StickyNoteNode[],
      nextEdges: LogicStringEdge[],
      nextGroups: GroupStringBox[]
    ) => {
      onSaveBoard({
        id: 'custom',
        name: 'Current Investigation Board',
        nodes: nextNodes,
        edges: nextEdges,
        groups: nextGroups,
      });
    },
    [onSaveBoard]
  );

  const nextAvailableSymbol = (): string => {
    const alphabet = ['p', 'q', 'r', 's', 't', 'u', 'v', 'w'];
    const used = new Set(nodes.map((n) => n.symbol));
    return alphabet.find((l) => !used.has(l)) ?? `p${nodes.length + 1}`;
  };

  const openAddPropositionModal = () => {
    if (nodes.length >= 6) return;
    soundEngine.playPencilScratch();
    setPropModalMode('add');
    setEditingNodeId(null);
    setModalText('');
    setModalTruth(true);
    setModalNegated(false);
  };

  const openEditPropositionModal = (node: StickyNoteNode) => {
    soundEngine.playPencilScratch();
    setPropModalMode('edit');
    setEditingNodeId(node.id);
    setModalText(node.text);
    setModalTruth(node.truthValue);
    setModalNegated(edges.some((e) => e.operator === 'NOT' && e.sourceId === node.id));
  };

  const handleSavePropositionModal = () => {
    const raw = modalText.trim();
    if (!raw) return;

    // Allow users to type ~p / ~q / ~Statement or ¬Statement directly in the text box
    const prefixNegMatch = /^[~¬!]\s*(.*)$/.exec(raw);
    const typedNegation = Boolean(prefixNegMatch);
    let cleanText = prefixNegMatch ? prefixNegMatch[1].trim() : raw;
    if (/^[a-z]$/i.test(cleanText)) {
      cleanText = `${typedNegation ? 'Not ' : ''}${cleanText.toLowerCase()}`;
    } else if (!cleanText) {
      cleanText = raw;
    }

    const shouldNegate = typedNegation ? true : modalNegated;

    if (propModalMode === 'add') {
      if (nodes.length >= 6) return;
      soundEngine.playPencilScratch();
      window.setTimeout(() => soundEngine.playCorkPin(), 80);
      const symbol = nextAvailableSymbol();
      const col = nodes.length % 3;
      const row = Math.floor(nodes.length / 3);
      const created: StickyNoteNode = {
        id: makeUid('note'),
        symbol,
        text: cleanText,
        truthValue: modalTruth,
        x: 56 + col * 245,
        y: 44 + row * 158,
      };
      const nextNodes = [...nodes, created];
      const nextEdges = shouldNegate
        ? [
            ...edges,
            {
              id: makeUid('edge'),
              operator: 'NOT' as const,
              sourceId: created.id,
            },
          ]
        : edges;
      setNodes(nextNodes);
      setEdges(nextEdges);
      setSelectedNodeId(created.id);
      setCustomFormulaOverride('');
      persistSnapshot(nextNodes, nextEdges, groups);
    } else if (propModalMode === 'edit' && editingNodeId) {
      soundEngine.playPencilScratch();
      window.setTimeout(() => soundEngine.playCorkPin(), 75);
      const nextNodes = nodes.map((n) =>
        n.id === editingNodeId
          ? { ...n, text: cleanText, truthValue: modalTruth }
          : n
      );
      const withoutNot = edges.filter(
        (e) => !(e.operator === 'NOT' && e.sourceId === editingNodeId)
      );
      const nextEdges = shouldNegate
        ? [
            ...withoutNot,
            {
              id: makeUid('edge'),
              operator: 'NOT' as const,
              sourceId: editingNodeId,
            },
          ]
        : withoutNot;
      setNodes(nextNodes);
      setEdges(nextEdges);
      setCustomFormulaOverride('');
      persistSnapshot(nextNodes, nextEdges, groups);
    }

    setPropModalMode(null);
    setEditingNodeId(null);
    setModalText('');
    setModalNegated(false);
  };

  const handleDeleteNote = useCallback(
    (id: string) => {
      soundEngine.playPaperCrumple();
      const nextNodes = nodesRef.current.filter((n) => n.id !== id);
      const nextEdges = edgesRef.current.filter(
        (e) => e.sourceId !== id && e.targetId !== id
      );
      const nextGroups = groupsRef.current
        .map((g) => ({ ...g, nodeIds: g.nodeIds.filter((nid) => nid !== id) }))
        .filter((g) => g.nodeIds.length >= 2);
      setNodes(nextNodes);
      setEdges(nextEdges);
      setGroups(nextGroups);
      setSelectedNodeId((prev) => (prev === id ? null : prev));
      setCustomFormulaOverride('');
      persistSnapshot(nextNodes, nextEdges, nextGroups);
    },
    [persistSnapshot]
  );

  const handleToggleNoteTruth = useCallback(
    (id: string) => {
      soundEngine.playCorkPin();
      const nextNodes = nodesRef.current.map((n) =>
        n.id === id ? { ...n, truthValue: !n.truthValue } : n
      );
      setNodes(nextNodes);
      persistSnapshot(nextNodes, edgesRef.current, groupsRef.current);
    },
    [persistSnapshot]
  );

  const toggleNodeNegation = (nodeId: string) => {
    soundEngine.playCorkPin();
    const alreadyNegated = edges.some(
      (e) => e.operator === 'NOT' && e.sourceId === nodeId
    );
    const nextEdges = alreadyNegated
      ? edges.filter((e) => !(e.operator === 'NOT' && e.sourceId === nodeId))
      : [
          ...edges,
          {
            id: makeUid('edge'),
            operator: 'NOT' as const,
            sourceId: nodeId,
          },
        ];
    setEdges(nextEdges);
    setCustomFormulaOverride('');
    persistSnapshot(nodes, nextEdges, groups);
  };

  const handleRemoveEdge = (edgeId: string) => {
    soundEngine.playPaperCrumple();
    const nextEdges = edges.filter((e) => e.id !== edgeId);
    setEdges(nextEdges);
    setCustomFormulaOverride('');
    persistSnapshot(nodes, nextEdges, groups);
  };

  const handleSwapEdgeDirection = (edgeId: string) => {
    soundEngine.playYarnStretch();
    const nextEdges = edges.map((e) =>
      e.id === edgeId && e.targetId
        ? { ...e, sourceId: e.targetId, targetId: e.sourceId }
        : e
    );
    setEdges(nextEdges);
    setCustomFormulaOverride('');
    persistSnapshot(nodes, nextEdges, groups);
  };

  const handleRemoveGroup = (groupId: string) => {
    soundEngine.playPaperCrumple();
    const nextGroups = groups.filter((g) => g.id !== groupId);
    setGroups(nextGroups);
    setCustomFormulaOverride('');
    persistSnapshot(nodes, edges, nextGroups);
  };

  const handleNodeClickForTool = (nodeId: string) => {
    setSelectedNodeId(nodeId);
    if (!activeTool) return;

    if (activeTool === 'GROUP') {
      soundEngine.playCorkPin();
      setGroupDraftIds((prev) =>
        prev.includes(nodeId) ? prev.filter((id) => id !== nodeId) : [...prev, nodeId]
      );
      return;
    }

    if (activeTool === 'NOT') {
      toggleNodeNegation(nodeId);
      setActiveTool(null);
      return;
    }

    if (!pendingSourceId) {
      soundEngine.playCorkPin();
      setPendingSourceId(nodeId);
      return;
    }

    if (pendingSourceId === nodeId) {
      setPendingSourceId(null);
      return;
    }

    soundEngine.playYarnStretch();
    const newEdge: LogicStringEdge = {
      id: makeUid('edge'),
      operator: activeTool,
      sourceId: pendingSourceId,
      targetId: nodeId,
    };
    const nextEdges = [...edges, newEdge];
    setEdges(nextEdges);
    setPendingSourceId(null);
    setActiveTool(null);
    setCustomFormulaOverride('');
    persistSnapshot(nodes, nextEdges, groups);
  };

  const handleCommitGroup = () => {
    if (groupDraftIds.length < 2) return;
    soundEngine.playYarnStretch();
    const nextGroups: GroupStringBox[] = [
      ...groups,
      {
        id: makeUid('grp'),
        label: `Group ${groups.length + 1}`,
        nodeIds: groupDraftIds,
        operator: groupOperator,
      },
    ];
    setGroups(nextGroups);
    setGroupDraftIds([]);
    setActiveTool(null);
    setCustomFormulaOverride('');
    persistSnapshot(nodes, edges, nextGroups);
  };

  const handleLoadPreset = (presetId: string) => {
    const preset = PRESET_BOARDS.find((p) => p.id === presetId);
    if (!preset) return;
    soundEngine.playCorkPin();
    setNodes(preset.nodes);
    setEdges(preset.edges);
    setGroups(preset.groups);
    setSelectedNodeId(null);
    setActiveTool(null);
    setPendingSourceId(null);
    setGroupDraftIds([]);
    setCustomFormulaOverride(
      preset.id === 'tautology_modus_ponens' ? '((p -> q) & p) -> q' : ''
    );
    persistSnapshot(preset.nodes, preset.edges, preset.groups);
  };

  const handleConfirmClearBoard = () => {
    soundEngine.playPaperCrumple();
    setNodes([]);
    setEdges([]);
    setGroups([]);
    setSelectedNodeId(null);
    setActiveTool(null);
    setPendingSourceId(null);
    setGroupDraftIds([]);
    setCustomFormulaOverride('');
    setClearConfirmOpen(false);
    persistSnapshot([], [], []);
  };

  const onNotePointerDown = (
    e: ReactPointerEvent<HTMLDivElement>,
    node: StickyNoteNode
  ) => {
    setSelectedNodeId(node.id);
    if (activeTool) return;
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragStateRef.current = {
      nodeId: node.id,
      offsetX: e.clientX - rect.left - node.x,
      offsetY: e.clientY - rect.top - node.y,
    };
    setDraggingNodeId(node.id);
  };

  const onEdgeBendPointerDown = (
    e: ReactPointerEvent<SVGGElement>,
    edgeId: string,
    x1: number,
    y1: number,
    x2: number,
    y2: number
  ) => {
    e.stopPropagation();
    soundEngine.playYarnStretch();
    bendDragRef.current = { edgeId, x1, y1, x2, y2 };
    setBendingEdgeId(edgeId);
  };

  const onBoardPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!bendDragRef.current && !dragStateRef.current) return;
    pendingPointerPosRef.current = { clientX: e.clientX, clientY: e.clientY };

    if (rafIdRef.current !== null) return;
    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      const pos = pendingPointerPosRef.current;
      const rect = boardRef.current?.getBoundingClientRect();
      if (!pos || !rect) return;

      const bend = bendDragRef.current;
      if (bend) {
        const px = Math.max(24, Math.min(rect.width - 24, pos.clientX - rect.left));
        const py = Math.max(24, Math.min(rect.height - 24, pos.clientY - rect.top));
        const mx = (bend.x1 + bend.x2) / 2;
        const my = (bend.y1 + bend.y2) / 2;
        const bendX = Math.round((px - mx) * 2);
        const bendY = Math.round((py - my) * 2);
        setEdges((prev) =>
          prev.map((edge) =>
            edge.id === bend.edgeId ? { ...edge, bend: { x: bendX, y: bendY } } : edge
          )
        );
        return;
      }

      const drag = dragStateRef.current;
      if (!drag) return;
      const nextX = Math.max(
        16,
        Math.min(rect.width - 230, pos.clientX - rect.left - drag.offsetX)
      );
      const nextY = Math.max(
        18,
        Math.min(rect.height - 140, pos.clientY - rect.top - drag.offsetY)
      );
      setNodes((prev) =>
        prev.map((n) => (n.id === drag.nodeId ? { ...n, x: nextX, y: nextY } : n))
      );
    });
  };

  const onBoardPointerUp = () => {
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (bendDragRef.current) {
      bendDragRef.current = null;
      setBendingEdgeId(null);
      soundEngine.playCorkPin();
      persistSnapshot(nodesRef.current, edgesRef.current, groupsRef.current);
    }
    if (dragStateRef.current) {
      dragStateRef.current = null;
      setDraggingNodeId(null);
      soundEngine.playCorkPin();
      persistSnapshot(nodesRef.current, edgesRef.current, groupsRef.current);
    }
  };

  // Global Keyboard Navigation inside Logic Board
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT';

      if (e.key === 'Escape') {
        if (propModalMode) {
          soundEngine.playBack();
          setPropModalMode(null);
          setEditingNodeId(null);
          return;
        }
        if (clearConfirmOpen) {
          soundEngine.playBack();
          setClearConfirmOpen(false);
          return;
        }
        if (activeTool) {
          soundEngine.playBack();
          setActiveTool(null);
          setPendingSourceId(null);
          setGroupDraftIds([]);
          return;
        }
        if (selectedNodeId) {
          setSelectedNodeId(null);
          return;
        }
        onBackToMenu();
        return;
      }

      if (isTyping || propModalMode || clearConfirmOpen) return;

      if (selectedNodeId) {
        const step = e.shiftKey ? 4 : 18;
        let dx = 0;
        let dy = 0;
        if (e.key === 'ArrowLeft') dx = -step;
        else if (e.key === 'ArrowRight') dx = step;
        else if (e.key === 'ArrowUp') dy = -step;
        else if (e.key === 'ArrowDown') dy = step;

        if (dx !== 0 || dy !== 0) {
          e.preventDefault();
          const rect = boardRef.current?.getBoundingClientRect();
          const maxW = rect ? rect.width - 230 : 720;
          const maxH = rect ? rect.height - 140 : 300;
          const updated = nodesRef.current.map((n) =>
            n.id === selectedNodeId
              ? {
                  ...n,
                  x: Math.max(16, Math.min(maxW, n.x + dx)),
                  y: Math.max(18, Math.min(maxH, n.y + dy)),
                }
              : n
          );
          setNodes(updated);
          persistSnapshot(updated, edgesRef.current, groupsRef.current);
          return;
        }

        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          handleDeleteNote(selectedNodeId);
          return;
        }

        if (e.key.toLowerCase() === 't') {
          e.preventDefault();
          handleToggleNoteTruth(selectedNodeId);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTool,
    clearConfirmOpen,
    handleDeleteNote,
    handleToggleNoteTruth,
    onBackToMenu,
    persistSnapshot,
    propModalMode,
    selectedNodeId,
  ]);

  const negatedNodeIds = useMemo(
    () => new Set(edges.filter((e) => e.operator === 'NOT').map((e) => e.sourceId)),
    [edges]
  );

  // Compile ONLY explicitly wired connectives / groups, or a lone single proposition.
  const compiledFormula = useMemo(() => {
    if (customFormulaOverride.trim()) return customFormulaOverride.trim();
    if (nodes.length === 0) return '';

    const nodeMap = new Map(nodes.map((n) => [n.id, n]));

    const exprForNode = (id: string): string => {
      const n = nodeMap.get(id);
      if (!n) return '';
      return negatedNodeIds.has(id) ? `¬${n.symbol}` : n.symbol;
    };

    const parts: string[] = [];

    for (const g of groups) {
      const syms = g.nodeIds.map(exprForNode).filter(Boolean);
      if (syms.length >= 2) {
        parts.push(`(${syms.join(` ${OPERATOR_SYMBOLS[g.operator]} `)})`);
      }
    }

    const binaryEdges = edges.filter((e) => e.operator !== 'NOT' && e.targetId);
    for (const edge of binaryEdges) {
      const left = exprForNode(edge.sourceId);
      const right = edge.targetId ? exprForNode(edge.targetId) : '';
      if (left && right) {
        parts.push(`(${left} ${OPERATOR_SYMBOLS[edge.operator]} ${right})`);
      }
    }

    if (parts.length > 0) {
      return parts.join(' ∧ ');
    }

    if (nodes.length === 1) {
      return exprForNode(nodes[0].id);
    }

    return '';
  }, [nodes, edges, groups, negatedNodeIds, customFormulaOverride]);

  const assignmentMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const n of nodes) {
      map[n.symbol] = n.truthValue;
    }
    return map;
  }, [nodes]);

  const allTrueMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const n of nodes) {
      map[n.symbol] = true;
    }
    return map;
  }, [nodes]);

  const allPremisesCurrentlyTrue = useMemo(
    () => nodes.length > 0 && nodes.every((n) => n.truthValue),
    [nodes]
  );

  const truthTable = useMemo(() => {
    if (!compiledFormula) return null;
    return generateTruthTable(compiledFormula);
  }, [compiledFormula]);

  const currentEval = useMemo(() => {
    if (!compiledFormula) return null;
    return evaluateFormulaAt(compiledFormula, assignmentMap);
  }, [compiledFormula, assignmentMap]);

  const allTrueEval = useMemo(() => {
    if (!compiledFormula) return null;
    return evaluateFormulaAt(compiledFormula, allTrueMap);
  }, [compiledFormula, allTrueMap]);

  const binaryEdgeCount = useMemo(
    () => edges.filter((e) => e.operator !== 'NOT' && e.targetId).length,
    [edges]
  );

  const impliesEdges = useMemo(
    () => edges.filter((e) => e.operator === 'IMPLIES' && e.targetId),
    [edges]
  );

  // Group binary edges by unordered node-pair key so parallel edges bend apart & get distinct colors
  const renderedEdges = useMemo(() => {
    const pairBuckets = new Map<string, LogicStringEdge[]>();
    const binaryEdges = edges.filter((e) => e.operator !== 'NOT' && e.targetId);

    for (const edge of binaryEdges) {
      if (!edge.targetId) continue;
      const pairKey = [edge.sourceId, edge.targetId].sort().join('::');
      const list = pairBuckets.get(pairKey) ?? [];
      list.push(edge);
      pairBuckets.set(pairKey, list);
    }

    return binaryEdges.map((edge) => {
      const pairKey = [edge.sourceId, edge.targetId ?? ''].sort().join('::');
      const group = pairBuckets.get(pairKey) ?? [edge];
      const slotIdx = group.findIndex((e) => e.id === edge.id);
      const count = group.length;
      const hasParallel = count > 1;
      const strokeColor = hasParallel
        ? PARALLEL_STRING_PALETTE[slotIdx % PARALLEL_STRING_PALETTE.length]
        : OPERATOR_BASE_COLOR[edge.operator as BinaryOperator];

      return {
        edge,
        slotIdx,
        count,
        hasParallel,
        strokeColor,
      };
    });
  }, [edges]);

  return (
    <div className="detective-desk-surface relative flex min-h-screen w-full flex-col overflow-x-hidden">
      {/* Warm Detective Lamp & Yellow-to-Orange Desk Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 bg-[radial-gradient(circle_at_18%_8%,rgba(253,224,71,0.22),transparent_48%),radial-gradient(circle_at_85%_90%,rgba(234,88,12,0.22),transparent_55%)]"
      />
      <div className="thh-grid-overlay pointer-events-none absolute inset-0 z-[1] opacity-40" />

      <UnifiedHeader
        title="Logic Board"
        backLabel="Main Menu"
        onBack={onBackToMenu}
        completedModulesCount={completedModulesCount}
        bestPercent={bestPercent}
      />

      <motion.div
        initial={{ x: 48 }}
        animate={{ x: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 24 }}
        className="relative z-10 mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6"
      >
        {/* Case Preset & Clear Controls */}
        <div className="mb-3 flex flex-wrap items-center justify-end gap-2">
          <select
            aria-label="Load Case Preset"
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) handleLoadPreset(e.target.value);
              e.target.value = '';
            }}
            className="aa-notched-sm border border-amber-500/50 bg-white/95 px-3 py-2 font-display text-xs font-semibold text-slate-900 shadow-sm backdrop-blur dark:border-amber-400/45 dark:bg-slate-950/90 dark:text-slate-100"
          >
            <option value="" disabled>
              Load Case File...
            </option>
            {PRESET_BOARDS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              soundEngine.playSelect();
              setClearConfirmOpen(true);
            }}
            disabled={nodes.length === 0 && edges.length === 0 && groups.length === 0}
            className="aa-notched-sm group inline-flex items-center gap-1.5 border border-rose-500/70 bg-white/95 px-3.5 py-2 font-display text-xs font-bold uppercase text-rose-700 shadow-sm backdrop-blur hover:bg-rose-50 disabled:opacity-40 dark:bg-slate-950/90 dark:text-rose-300 dark:hover:bg-rose-950/70"
          >
            <RotateCcw className="h-3.5 w-3.5 icon-outline-fill" />
            Clear
          </button>
        </div>

        {/* Action & Colored Connective Toolbar */}
        <div className="aa-notched-sm mb-3 flex flex-wrap items-center justify-between gap-3 border border-amber-600/45 bg-[#FAF6ED]/95 p-3 text-slate-900 shadow-lg backdrop-blur-md dark:border-amber-400/35 dark:bg-[#140B0E]/92 dark:text-slate-100">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={openAddPropositionModal}
              disabled={nodes.length >= 6}
              className="aa-notched-sm group inline-flex items-center gap-2 border border-amber-300 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-4 py-2 font-display text-xs font-extrabold tracking-wide uppercase text-slate-950 shadow-sm transition-transform hover:scale-[1.02] disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 icon-outline-fill" />
              Add Proposition
            </button>
            <span className="font-mono text-xs text-slate-700 dark:text-amber-200/80">
              {nodes.length}/6 Notes · {binaryEdgeCount} Link{binaryEdgeCount === 1 ? '' : 's'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['NOT', 'AND', 'OR', 'IMPLIES', 'IFF'] as LogicOperator[]).map((op) => {
              const active = activeTool === op;
              const palette = OPERATOR_BUTTON_STYLES[op];
              return (
                <button
                  key={op}
                  type="button"
                  onClick={() => {
                    soundEngine.playYarnStretch();
                    setActiveTool(active ? null : op);
                    setPendingSourceId(null);
                    setGroupDraftIds([]);
                  }}
                  className={`aa-notched-sm inline-flex items-center justify-center border px-3.5 py-1.5 font-mono text-sm font-black transition-all whitespace-nowrap shrink-0 ${
                    active ? palette.active : palette.idle
                  }`}
                  title={OPERATOR_NAMES[op]}
                >
                  <span className={active ? 'text-white' : palette.symbolColor}>
                    {OPERATOR_SYMBOLS[op]}
                  </span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                soundEngine.playYarnStretch();
                setActiveTool(activeTool === 'GROUP' ? null : 'GROUP');
                setPendingSourceId(null);
                setGroupDraftIds([]);
              }}
              className={`aa-notched-sm group inline-flex items-center gap-1.5 border px-3 py-1.5 font-display text-xs font-bold uppercase transition-colors whitespace-nowrap shrink-0 ${
                activeTool === 'GROUP'
                  ? 'border-yellow-200 bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500 text-slate-950'
                  : 'border-violet-400/70 bg-violet-50 text-violet-900 hover:bg-violet-100 dark:border-violet-500/60 dark:bg-violet-950/75 dark:text-violet-200 dark:hover:bg-violet-900/80'
              }`}
            >
              <Layers className="h-3.5 w-3.5 icon-outline-fill" />
              Group
            </button>
          </div>
        </div>

        {/* Active Wiring Prompt */}
        {activeTool && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/70 bg-amber-50/95 px-4 py-2 text-xs text-slate-900 shadow dark:border-amber-400/50 dark:bg-[#1E110E]/95 dark:text-amber-200">
            {activeTool === 'NOT' && (
              <span>
                Click any pinned note to toggle Negation (¬). Clicking an already-negated note removes ¬ and returns it to positive.
              </span>
            )}
            {activeTool === 'IMPLIES' && (
              <span>
                {pendingSourceId
                  ? 'Now click the 2nd proposition (Consequent / THEN) to complete the → yarn string.'
                  : 'Click the 1st proposition (Antecedent / IF) to start a Conditional (→) yarn string.'}
              </span>
            )}
            {activeTool !== 'NOT' && activeTool !== 'GROUP' && activeTool !== 'IMPLIES' && (
              <span>
                {pendingSourceId
                  ? `Now click the target note to stretch the ${OPERATOR_NAMES[activeTool]} yarn string.`
                  : `Click the first note to start a ${OPERATOR_NAMES[activeTool]} yarn string.`}
              </span>
            )}
            {activeTool === 'GROUP' && (
              <div className="flex flex-wrap items-center gap-2">
                <span>Select 2+ notes ({groupDraftIds.length} chosen)</span>
                <select
                  value={groupOperator}
                  onChange={(e) => setGroupOperator(e.target.value as BinaryOperator)}
                  className="rounded border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="AND">∧</option>
                  <option value="OR">∨</option>
                  <option value="IMPLIES">→</option>
                  <option value="IFF">↔</option>
                </select>
                <button
                  type="button"
                  disabled={groupDraftIds.length < 2}
                  onClick={handleCommitGroup}
                  className="rounded bg-amber-400 px-2.5 py-1 font-bold text-slate-950 disabled:opacity-40"
                >
                  Apply Group
                </button>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                soundEngine.playBack();
                setActiveTool(null);
                setPendingSourceId(null);
                setGroupDraftIds([]);
              }}
              className="font-semibold underline"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Active Groups Chips */}
        {groups.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {groups.map((grp) => {
              const syms = grp.nodeIds
                .map((id) => {
                  const n = nodes.find((item) => item.id === id);
                  if (!n) return null;
                  return negatedNodeIds.has(n.id) ? `¬${n.symbol}` : n.symbol;
                })
                .filter(Boolean);
              return (
                <div
                  key={grp.id}
                  className="inline-flex items-center gap-2 rounded-lg border border-amber-500/60 bg-white/95 px-3 py-1 font-mono text-xs text-slate-900 dark:border-amber-400/50 dark:bg-slate-950/90 dark:text-amber-200"
                >
                  <span>
                    {grp.label}: ({syms.join(` ${OPERATOR_SYMBOLS[grp.operator]} `)})
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${grp.label}`}
                    onClick={() => handleRemoveGroup(grp.id)}
                    className="text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Detective Desk Leather Blotter Border + Wooden Corkboard */}
        <div className="relative rounded-2xl border-2 border-amber-900/60 bg-[#1B120C]/85 p-3 shadow-[0_28px_70px_rgba(0,0,0,0.65)]">

          <div className="relative rounded-xl border-[10px] border-[#5C3A1E] bg-[#3B2311] p-1 shadow-[inset_0_2px_10px_rgba(0,0,0,0.6)] ring-2 ring-[#8D5B34]/65">
            {/* Brass Corner Reinforcements */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 left-1.5 z-30 h-2.5 w-2.5 rounded-full border border-amber-900 bg-amber-300 shadow"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 right-1.5 z-30 h-2.5 w-2.5 rounded-full border border-amber-900 bg-amber-300 shadow"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1.5 left-1.5 z-30 h-2.5 w-2.5 rounded-full border border-amber-900 bg-amber-300 shadow"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute right-1.5 bottom-1.5 z-30 h-2.5 w-2.5 rounded-full border border-amber-900 bg-amber-300 shadow"
            />

            <div
              ref={boardRef}
              onPointerMove={onBoardPointerMove}
              onPointerUp={onBoardPointerUp}
              onPointerLeave={onBoardPointerUp}
              className="real-corkboard relative h-[430px] w-full overflow-hidden rounded-md touch-none"
            >
              {nodes.length === 0 && (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                  <div className="rounded-lg border border-amber-900/35 bg-[#FFFDF5]/95 px-6 py-5 text-slate-900 shadow-lg">
                    <p className="font-display text-base font-extrabold uppercase text-[#5C3A1E]">
                      Detective Corkboard Empty
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Click <strong>Add Proposition</strong> above to pin a claim, or load a Case File.
                    </p>
                  </div>
                </div>
              )}

              {/* Physical Sticky Notes with Colored Pushpins (z-10) */}
              {nodes.map((node, index) => {
                const isPending = pendingSourceId === node.id;
                const isSelected = selectedNodeId === node.id;
                const isDragging = draggingNodeId === node.id;
                const isInGroupDraft = groupDraftIds.includes(node.id);
                const hasNot = negatedNodeIds.has(node.id);
                const slightTilt = index % 2 === 0 ? -0.7 : 0.7;

                return (
                  <div
                    key={node.id}
                    onPointerDown={(e) => onNotePointerDown(e, node)}
                    onClick={() => handleNodeClickForTool(node.id)}
                    style={{
                      transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
                      zIndex: isDragging ? 30 : isSelected ? 15 : 10,
                    }}
                    className={`absolute top-0 left-0 w-56 select-none ${
                      activeTool
                        ? 'cursor-pointer'
                        : isDragging
                          ? 'cursor-grabbing'
                          : 'cursor-grab'
                    }`}
                  >
                    <motion.div
                      animate={
                        isDragging
                          ? {
                              scale: 1.06,
                              y: -6,
                              rotate: [slightTilt, slightTilt - 2.2, slightTilt + 2.0, slightTilt - 1.2, slightTilt],
                            }
                          : {
                              scale: 1,
                              y: 0,
                              rotate: slightTilt,
                            }
                      }
                      transition={
                        isDragging
                          ? {
                              scale: { duration: 0.14 },
                              y: { duration: 0.14 },
                              rotate: { repeat: Infinity, duration: 0.36, ease: 'easeInOut' },
                            }
                          : { type: 'spring', stiffness: 360, damping: 24 }
                      }
                      className={`relative rounded-sm border bg-[#FFF9E6] p-3.5 pt-5 text-slate-900 transition-shadow ${
                        isDragging
                          ? 'shadow-[0_22px_34px_rgba(20,10,4,0.62)]'
                          : 'shadow-[0_8px_18px_rgba(30,15,5,0.42)]'
                      } ${
                        isPending || isInGroupDraft
                          ? 'border-rose-600 ring-3 ring-amber-300'
                          : isSelected
                            ? 'border-amber-500 ring-2 ring-amber-400'
                            : hasNot
                              ? 'border-rose-500 ring-2 ring-rose-500/50'
                              : 'border-amber-900/25'
                      }`}
                    >
                      {/* Physical Pushpin */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2"
                      >
                        <div
                          className={`h-5 w-5 rounded-full border-2 border-white/85 shadow-[0_3px_5px_rgba(0,0,0,0.55)] ${
                            node.truthValue ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-1.5 border-b border-amber-900/15 pb-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-mono text-sm font-extrabold ${
                              hasNot ? 'text-rose-700' : 'text-slate-900'
                            }`}
                          >
                            {hasNot ? `¬${node.symbol} (~${node.symbol})` : node.symbol}
                          </span>
                          <button
                            type="button"
                            title="Click to flip T / F"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleNoteTruth(node.id);
                            }}
                            className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-extrabold transition-colors ${
                              node.truthValue
                                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                                : 'bg-rose-600 text-white hover:bg-rose-500'
                            }`}
                          >
                            {node.truthValue ? 'T' : 'F'}
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title={
                              hasNot
                                ? `Remove negation (back to ${node.symbol})`
                                : `Negate (${node.symbol} → ¬${node.symbol})`
                            }
                            aria-label={`Toggle negation on ${node.symbol}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleNodeNegation(node.id);
                            }}
                            className={`rounded border px-1.5 py-0.5 font-mono text-xs font-extrabold transition-colors ${
                              hasNot
                                ? 'border-rose-700 bg-rose-700 text-white hover:bg-rose-600'
                                : 'border-slate-300 bg-white text-slate-700 hover:border-rose-600 hover:text-rose-700'
                            }`}
                          >
                            ¬
                          </button>
                          <button
                            type="button"
                            title="Edit Proposition"
                            aria-label={`Edit ${node.symbol}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditPropositionModal(node);
                            }}
                            className="rounded p-1 text-slate-600 hover:bg-amber-200/70 hover:text-slate-950"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            title="Remove Proposition"
                            aria-label={`Remove ${node.symbol}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteNote(node.id);
                            }}
                            className="rounded p-1 text-slate-500 hover:bg-rose-100 hover:text-rose-700"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="mt-2 text-xs leading-relaxed font-medium text-slate-800">
                        {node.text}
                      </p>
                    </motion.div>
                  </div>
                );
              })}

              {/* Bendable Logic Yarn Strings Overlaid ABOVE Sticky Notes (z-20) */}
              <svg className="pointer-events-none absolute inset-0 z-20 h-full w-full">
                {renderedEdges.map(({ edge, slotIdx, count, hasParallel, strokeColor }) => {
                  const src = nodes.find((n) => n.id === edge.sourceId);
                  const dst = nodes.find((n) => n.id === edge.targetId);
                  if (!src || !dst) return null;

                  // Anchor yarn near the top pushpin / upper border of each sticky note
                  const x1 = src.x + 112;
                  const y1 = src.y + 8;
                  const x2 = dst.x + 112;
                  const y2 = dst.y + 8;

                  const dx = x2 - x1;
                  const dy = y2 - y1;
                  const len = Math.max(1, Math.hypot(dx, dy));
                  const nx = -dy / len;
                  const ny = dx / len;

                  // Automatic perpendicular curve separation when 2+ connectives link the same two notes
                  const autoBendMagnitude = hasParallel
                    ? (slotIdx - (count - 1) / 2) * 95
                    : 0;
                  const bendX = edge.bend ? edge.bend.x : nx * autoBendMagnitude;
                  const bendY = edge.bend ? edge.bend.y : ny * autoBendMagnitude;

                  const cx = (x1 + x2) / 2 + bendX;
                  const cy = (y1 + y2) / 2 + bendY;

                  // Quadratic Bezier point at t (0..1)
                  const pointAt = (t: number) => {
                    const mt = 1 - t;
                    return {
                      x: mt * mt * x1 + 2 * mt * t * cx + t * t * x2,
                      y: mt * mt * y1 + 2 * mt * t * cy + t * t * y2,
                    };
                  };

                  // Tangent angle at t
                  const angleAt = (t: number) => {
                    const tx = 2 * (1 - t) * (cx - x1) + 2 * t * (x2 - cx);
                    const ty = 2 * (1 - t) * (cy - y1) + 2 * t * (y2 - cy);
                    return (Math.atan2(ty, tx) * 180) / Math.PI;
                  };

                  const midPt = pointAt(0.5);
                  const firstPt = pointAt(0.24);
                  const secondPt = pointAt(0.76);
                  const arrowPt = pointAt(0.64);
                  const arrowDeg = angleAt(0.64);

                  const isImplies = edge.operator === 'IMPLIES';
                  const isBending = bendingEdgeId === edge.id;
                  const srcSym = negatedNodeIds.has(src.id) ? `¬${src.symbol}` : src.symbol;
                  const dstSym = negatedNodeIds.has(dst.id) ? `¬${dst.symbol}` : dst.symbol;
                  const pathD = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
                  const shadowPathD = `M ${x1} ${y1 + 3} Q ${cx} ${cy + 4} ${x2} ${y2 + 3}`;

                  return (
                    <g key={edge.id}>
                      {/* Yarn shadow on notes & cork */}
                      <path
                        d={shadowPathD}
                        fill="none"
                        stroke="rgba(15, 7, 3, 0.42)"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                      />

                      {/* Taut Colored Yarn Strand */}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isBending ? '4.5' : '3.4'}
                        strokeLinecap="round"
                      />

                      {/* Pin tacks at both endpoints */}
                      <circle
                        cx={x1}
                        cy={y1}
                        r="4"
                        fill={strokeColor}
                        stroke="#FFFDF5"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={x2}
                        cy={y2}
                        r="4"
                        fill={strokeColor}
                        stroke="#FFFDF5"
                        strokeWidth="1.5"
                      />

                      {/* Directional Arrowhead + 1st (IF) / 2nd (THEN) String Markers for → */}
                      {isImplies && (
                        <>
                          <g transform={`translate(${arrowPt.x}, ${arrowPt.y}) rotate(${arrowDeg})`}>
                            <polygon
                              points="10,0 -7,-6.5 -4,0 -7,6.5"
                              fill="#FBBF24"
                              stroke="#1E1B18"
                              strokeWidth="1.5"
                            />
                          </g>
                          <g transform={`translate(${firstPt.x}, ${firstPt.y - 18})`}>
                            <rect
                              x="-33"
                              y="-10"
                              width="66"
                              height="18"
                              rx="4"
                              fill="#0F172A"
                              stroke="#38BDF8"
                              strokeWidth="1.2"
                            />
                            <text
                              x="0"
                              y="2.5"
                              textAnchor="middle"
                              fill="#E0F2FE"
                              fontSize="9.5"
                              fontFamily="JetBrains Mono, monospace"
                              fontWeight="700"
                            >
                              1st: {srcSym} (IF)
                            </text>
                          </g>
                          <g transform={`translate(${secondPt.x}, ${secondPt.y - 18})`}>
                            <rect
                              x="-40"
                              y="-10"
                              width="80"
                              height="18"
                              rx="4"
                              fill="#0F172A"
                              stroke="#FBBF24"
                              strokeWidth="1.2"
                            />
                            <text
                              x="0"
                              y="2.5"
                              textAnchor="middle"
                              fill="#FEF3C7"
                              fontSize="9.5"
                              fontFamily="JetBrains Mono, monospace"
                              fontWeight="700"
                            >
                              2nd: {dstSym} (THEN)
                            </text>
                          </g>
                        </>
                      )}

                      {/* Draggable Bend Handle Puck at Midpoint */}
                      <g
                        onPointerDown={(e) =>
                          onEdgeBendPointerDown(e, edge.id, x1, y1, x2, y2)
                        }
                        className="pointer-events-auto cursor-grab active:cursor-grabbing"
                      >
                        <title>Drag to bend this Logic String</title>
                        <circle
                          cx={midPt.x}
                          cy={midPt.y}
                          r={isBending ? 17 : 15}
                          fill="#181210"
                          stroke={strokeColor}
                          strokeWidth="2.8"
                        />
                        <text
                          x={midPt.x}
                          y={midPt.y + 4.5}
                          textAnchor="middle"
                          fill="#FDE68A"
                          fontSize="13.5"
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight="800"
                        >
                          {OPERATOR_SYMBOLS[edge.operator]}
                        </text>
                      </g>

                      {/* Explicit String Delete Badge */}
                      <g
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveEdge(edge.id);
                        }}
                        className="pointer-events-auto cursor-pointer"
                      >
                        <title>Remove this Logic String</title>
                        <circle
                          cx={midPt.x + 15}
                          cy={midPt.y - 13}
                          r="7.5"
                          fill="#DC2626"
                          stroke="#FFFFFF"
                          strokeWidth="1.4"
                        />
                        <text
                          x={midPt.x + 15}
                          y={midPt.y - 9.8}
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="10"
                          fontFamily="sans-serif"
                          fontWeight="800"
                        >
                          ×
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>

        {/* Conditional (→) Antecedent / Consequent String Order Inspector */}
        {impliesEdges.length > 0 && (
          <div className="aa-notched-sm mt-3 space-y-2 border border-sky-400/50 bg-[#FAF6ED]/95 p-3.5 text-xs text-slate-900 shadow backdrop-blur-md dark:bg-[#140B0E]/95 dark:text-slate-100">
            {impliesEdges.map((edge) => {
              const src = nodes.find((n) => n.id === edge.sourceId);
              const dst = nodes.find((n) => n.id === edge.targetId);
              if (!src || !dst) return null;
              const srcSym = negatedNodeIds.has(src.id) ? `¬${src.symbol}` : src.symbol;
              const dstSym = negatedNodeIds.has(dst.id) ? `¬${dst.symbol}` : dst.symbol;
              return (
                <div
                  key={edge.id}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-sky-700 dark:text-sky-300">
                      1st (IF): {srcSym}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      “{src.text}”
                    </span>
                    <span className="font-mono font-extrabold text-rose-700 dark:text-amber-300">
                      →
                    </span>
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                      2nd (THEN): {dstSym}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      “{dst.text}”
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSwapEdgeDirection(edge.id)}
                    className="aa-notched-sm inline-flex items-center gap-1 border border-slate-300 bg-white px-2.5 py-1 font-display text-[11px] font-bold uppercase text-slate-800 hover:border-amber-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-amber-300 whitespace-nowrap shrink-0"
                  >
                    <ArrowLeftRight className="h-3 w-3" />
                    Swap 1st ↔ 2nd
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom Formula, Logical Validity & Truth Table Drawer */}
        <div className="aa-notched-sm mt-3 border border-amber-600/45 bg-[#FAF6ED]/95 text-slate-900 shadow-lg backdrop-blur-md dark:border-amber-400/40 dark:bg-[#140B0E]/95 dark:text-slate-100">
          <button
            type="button"
            onClick={() => {
              soundEngine.playSelect();
              setInspectorOpen((o) => !o);
            }}
            className="flex w-full flex-wrap items-center justify-between gap-4 px-5 py-3.5 text-left"
          >
            <div className="flex flex-wrap items-center gap-2.5 text-sm">
              {compiledFormula ? (
                <>
                  <span className="font-mono font-bold text-slate-950 dark:text-white">
                    {compiledFormula}
                  </span>
                  {truthTable?.valid && (
                    <>
                      <span className="text-slate-400 dark:text-slate-500">·</span>
                      <span
                        className={`font-mono text-xs font-bold ${
                          currentEval?.value
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        Current: {currentEval?.value ? 'TRUE' : 'FALSE'}
                      </span>
                      <span className="text-slate-400 dark:text-slate-500">·</span>
                      <span
                        className={`font-mono text-xs font-bold ${
                          truthTable.classification === 'TAUTOLOGY'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : truthTable.classification === 'CONTRADICTION'
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {truthTable.classification}
                      </span>

                      {/* Logical Validity Check: If all premises are true, is the compound proposition true? */}
                      {allTrueEval?.valid && (
                        <>
                          <span className="text-slate-400 dark:text-slate-500">·</span>
                          <span
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[11px] font-extrabold ${
                              allTrueEval.value
                                ? 'bg-emerald-600/15 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300'
                                : 'bg-rose-600/15 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300'
                            }`}
                          >
                            {allTrueEval.value ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5 shrink-0" />
                            )}
                            {allTrueEval.value
                              ? allPremisesCurrentlyTrue
                                ? 'Logically Valid (All Premises T → True)'
                                : 'Valid When All Premises T'
                              : allPremisesCurrentlyTrue
                                ? 'Logically Invalid (All Premises T → False)'
                                : 'Invalid When All Premises T'}
                          </span>
                        </>
                      )}
                    </>
                  )}
                </>
              ) : nodes.length >= 2 && binaryEdgeCount === 0 && groups.length === 0 ? (
                <span className="font-display text-xs font-semibold text-amber-800 dark:text-amber-300">
                  Unconnected notes — select ∧, ∨, →, ↔, or Group above to link
                </span>
              ) : (
                <span className="font-display text-xs font-semibold text-slate-500 dark:text-slate-400">
                  No Expression Compiled
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-rose-700 dark:text-amber-300 shrink-0">
              {inspectorOpen ? 'Hide Table' : 'Truth Table'}
              {inspectorOpen ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </span>
          </button>

          {inspectorOpen && (
            <div className="grid grid-cols-1 gap-5 border-t border-amber-600/25 px-5 py-4 lg:grid-cols-12 dark:border-amber-400/20">
              <div className="space-y-3 lg:col-span-5">
                <label
                  htmlFor="custom-formula-input"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-400"
                >
                  Edit Symbolic Formula Directly
                </label>
                <input
                  id="custom-formula-input"
                  type="text"
                  value={customFormulaOverride || compiledFormula}
                  onChange={(e) => setCustomFormulaOverride(e.target.value)}
                  placeholder="e.g. (p -> q) & (p & ~q)"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                {truthTable && !truthTable.valid && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{truthTable.error}</p>
                )}
                {allTrueEval?.valid && (
                  <div className="rounded-lg border border-amber-500/35 bg-amber-50/80 p-3 text-xs leading-relaxed text-slate-700 dark:border-amber-400/25 dark:bg-slate-950/70 dark:text-slate-300">
                    <strong className="text-slate-950 dark:text-amber-200">
                      Logical Validity Test:
                    </strong>{' '}
                    {allTrueEval.value
                      ? 'Setting every premise note to True (T) produces a TRUE compound conclusion.'
                      : 'Even when every premise note is True (T), this expression evaluates to FALSE.'}
                  </div>
                )}
              </div>

              <div className="lg:col-span-7">
                {truthTable?.valid ? (
                  <div className="max-h-56 overflow-auto rounded-xl border border-slate-300 dark:border-slate-800">
                    <table className="w-full text-left font-mono text-xs">
                      <thead className="sticky top-0 bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                        <tr>
                          {truthTable.variables.map((v) => (
                            <th key={v} className="px-3 py-2">
                              {v}
                            </th>
                          ))}
                          {truthTable.negatedVariables.map((nv) => (
                            <th
                              key={`neg-${nv}`}
                              className="px-3 py-2 text-rose-700 dark:text-rose-300"
                            >
                              ~{nv} (¬{nv})
                            </th>
                          ))}
                          <th className="px-3 py-2 text-orange-700 dark:text-amber-300">
                            {truthTable.normalized}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {truthTable.rows.map((row, idx) => (
                          <tr key={idx} className="bg-white/80 dark:bg-slate-950/60">
                            {truthTable.variables.map((v) => (
                              <td
                                key={v}
                                className={`px-3 py-1.5 ${
                                  row.assignment[v]
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-rose-700 dark:text-rose-400'
                                }`}
                              >
                                {row.assignment[v] ? 'T' : 'F'}
                              </td>
                            ))}
                            {truthTable.negatedVariables.map((nv) => {
                              const negVal = !row.assignment[nv];
                              return (
                                <td
                                  key={`neg-${nv}`}
                                  className={`px-3 py-1.5 font-semibold ${
                                    negVal
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-rose-700 dark:text-rose-400'
                                  }`}
                                >
                                  {negVal ? 'T' : 'F'}
                                </td>
                              );
                            })}
                            <td
                              className={`px-3 py-1.5 font-bold ${
                                row.result
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-rose-700 dark:text-rose-400'
                              }`}
                            >
                              {row.result ? 'T' : 'F'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                    Wire at least one connective between notes (or type a formula on the left) to generate its truth table.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </motion.div>

      {/* Add / Edit Proposition Modal */}
      {propModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.94, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="aa-notched-plate w-full max-w-md border-2 border-amber-400/60 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140B0E] dark:text-slate-100"
          >
            <div className="flex items-center justify-between border-b border-amber-600/30 pb-3 dark:border-amber-400/25">
              <div>
                <div className="font-mono text-xs font-bold uppercase text-rose-700 dark:text-amber-300">
                  Proposition{' '}
                  {propModalMode === 'add'
                    ? nextAvailableSymbol()
                    : nodes.find((n) => n.id === editingNodeId)?.symbol}
                </div>
                <h2 className="font-display text-lg font-extrabold uppercase">
                  {propModalMode === 'add' ? 'Add Proposition' : 'Edit Proposition'}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close Proposition Modal"
                onClick={() => {
                  soundEngine.playBack();
                  setPropModalMode(null);
                  setEditingNodeId(null);
                }}
                className="p-1 text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-amber-300"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="proposition-content-input"
                  className="block font-display text-xs font-bold uppercase text-slate-600 dark:text-slate-300"
                >
                  Declarative Statement
                </label>
                <textarea
                  id="proposition-content-input"
                  rows={3}
                  autoFocus
                  value={modalText}
                  onChange={(e) => {
                    soundEngine.playPencilScratch();
                    const val = e.target.value;
                    setModalText(val);
                    if (/^[~¬!]/.test(val.trim())) {
                      setModalNegated(true);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSavePropositionModal();
                    }
                  }}
                  placeholder='e.g., "It rained outside" or "~It rained outside" (~q)'
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <p className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  Tip: Prefix with <strong>~</strong> (like <strong>~q</strong>) or toggle Negation below to negate.
                </p>
              </div>

              <div>
                <span className="block font-display text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                  Polarity (Positive / Negated ~ / ¬)
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playCorkPin();
                      setModalNegated(false);
                    }}
                    className={`aa-notched-sm border py-2 font-mono text-xs font-bold transition-colors ${
                      !modalNegated
                        ? 'border-amber-500 bg-amber-400 text-slate-950'
                        : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    Positive ({propModalMode === 'add' ? nextAvailableSymbol() : nodes.find((n) => n.id === editingNodeId)?.symbol})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playCorkPin();
                      setModalNegated(true);
                    }}
                    className={`aa-notched-sm border py-2 font-mono text-xs font-bold transition-colors ${
                      modalNegated
                        ? 'border-rose-500 bg-rose-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    Negated (~{propModalMode === 'add' ? nextAvailableSymbol() : nodes.find((n) => n.id === editingNodeId)?.symbol} / ¬)
                  </button>
                </div>
              </div>

              <div>
                <span className="block font-display text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                  Initial Truth Value
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playCorkPin();
                      setModalTruth(true);
                    }}
                    className={`aa-notched-sm border py-2 font-mono text-xs font-bold transition-colors ${
                      modalTruth
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    T · True
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playCorkPin();
                      setModalTruth(false);
                    }}
                    className={`aa-notched-sm border py-2 font-mono text-xs font-bold transition-colors ${
                      !modalTruth
                        ? 'border-rose-500 bg-rose-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    F · False
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setPropModalMode(null);
                  setEditingNodeId(null);
                }}
                className="aa-notched-sm border border-slate-300 px-4 py-2 font-display text-xs font-bold uppercase text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!modalText.trim()}
                onClick={handleSavePropositionModal}
                className="aa-notched-sm border border-amber-300 bg-gradient-to-r from-yellow-300 via-amber-400 to-orange-500 px-5 py-2 font-display text-xs font-extrabold uppercase text-slate-950 hover:brightness-105 disabled:opacity-40"
              >
                {propModalMode === 'add' ? 'Pin to Corkboard' : 'Save Changes'}
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Clear Board Confirmation Modal */}
      {clearConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.94, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="aa-notched-plate w-full max-w-md border-2 border-rose-500/70 bg-[#FAF6ED] p-6 text-slate-900 shadow-2xl dark:bg-[#140B0E] dark:text-slate-100"
          >
            <div className="flex items-center gap-2.5 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h2 className="font-display text-lg font-extrabold uppercase">
                Clear Corkboard?
              </h2>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              This will remove all pinned propositions, yarn links, and groups currently on the board.
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playBack();
                  setClearConfirmOpen(false);
                }}
                className="aa-notched-sm border border-slate-300 px-4 py-2 font-display text-xs font-bold uppercase text-slate-700 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClearBoard}
                className="aa-notched-sm bg-rose-700 px-5 py-2 font-display text-xs font-extrabold uppercase text-white hover:bg-rose-600"
              >
                Clear Board
              </button>
            </div>
          </motion.div>
        </div>
      )}

      <BottomControlBar
        leftCaption="Pin notes, drag yarn medallions to bend links, and check logical validity below."
        controls={[
          { keys: 'Arrows', action: 'Move Note' },
          { keys: 'T', action: 'Flip T/F' },
          { keys: 'Del', action: 'Remove' },
          { keys: 'F1', action: 'Help' },
          { keys: 'Esc', action: 'Main Menu' },
        ]}
      />
    </div>
  );
}
