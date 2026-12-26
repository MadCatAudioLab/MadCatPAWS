import { createElement, Gauge, Sparkles, Keyboard, LayoutGrid, SquareCode, Settings, ChevronRight, Plus, Minus, Maximize, Usb, RotateCcw, Upload, Download, Cpu, CircleHelp, Check, Globe, PawPrint, Layers, RotateCw, CircleDot, Command, Grid2x2, Send, Sun, Moon, Hash, Type } from 'lucide';

const ICONS = { Gauge, Sparkles, Keyboard, LayoutGrid, SquareCode, Settings, ChevronRight, Plus, Minus, Maximize, Usb, RotateCcw, Upload, Download, Cpu, CircleHelp, Check, Globe, PawPrint, Layers, RotateCw, CircleDot, Command, Grid2x2, Send, Sun, Moon, Hash, Type };
export const icon = (name, size = 18) => createElement(ICONS[name], { width: size, height: size, 'stroke-width': 1.8 });
