import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender, Component, computed, DestroyRef, effect, ElementRef, inject, signal, viewChild, viewChildren,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';
import blogPosts from '../../.blog-build/posts.json';
import projects from '../projects.json';
import { animateNetwork } from './ambient-network';

type Category = 'all' | 'cybersecurity' | 'web';
type Project = (typeof projects)[number];
type BlogPost = {
  slug: string;
  title: string;
  summary: string;
  date: string;
  dateLabel: string;
  cover: string;
  coverAlt: string;
  href: string;
};
type WebResult = { title: string; href: string; hostname: string; snippet: string };
type TerminalResult = {
  response: string;
  error?: boolean;
  results?: WebResult[];
};
type TerminalCommand = {
  usage?: string;
  description: string;
  run: (argument: string) => TerminalResult | Promise<TerminalResult> | undefined;
};
const motionPreferenceKey = 'st-portfolio-motion-paused';

@Component({
  selector: 'portfolio-root',
  templateUrl: './portfolio.html',
  host: { '[class.motion-enabled]': 'motionEnabled()' },
})
export class Portfolio {
  readonly navigation = [
    { id: 'about', label: 'About' },
    { id: 'projects', label: 'Labs & Projects' },
    { id: 'stack', label: 'Tech Stack' },
    { id: 'experience', label: 'Experience' },
    { id: 'blog', label: 'Blog' },
    { id: 'contact', label: 'Contact' },
  ];
  readonly blogPosts: readonly BlogPost[] = blogPosts;
  readonly credentials = [
    { tone: 'green', symbol: '✓', label: 'Certification', title: 'CompTIA CySA+', description: 'Threat detection and SOC analytics' },
    { tone: 'cyan', symbol: 'MSc', label: 'Postgraduate', title: 'MSc Cybersecurity', description: 'Leeds Beckett University, UK' },
    { tone: 'blue', symbol: '</>', label: 'Engineering', title: 'Full-stack web apps', description: 'Angular, Node.js and TypeScript' },
    { tone: 'purple', symbol: '>_', label: 'Hands-on labs', title: 'AD & SOC Labs', description: 'Splunk, Windows logs and forensics' },
  ];
  readonly stack = [
    { tone: 'green', symbol: '◎', title: 'Security & SIEM', tools: ['Splunk', 'Elastic Stack', 'Wazuh', 'TheHive', 'Active Directory', 'Group Policy', 'Autopsy'] },
    { tone: 'cyan', symbol: '</>', title: 'Web & Languages', tools: ['TypeScript', 'JavaScript', 'Angular', 'Node.js', 'HTML & CSS', 'Python', 'REST APIs'] },
    { tone: 'purple', symbol: '▣', title: 'Infrastructure & ML', tools: ['Debian Linux', 'VirtualBox', 'Cloudflare Workers', 'Cloudflare D1', 'XGBoost', 'Git & GitHub'] },
  ];
  readonly experience = [
    {
      tone: 'cyan',
      title: 'In-field Mechanic Operations Specialist',
      organisation: 'Lime Technology via Sidekicker',
      detail: 'Auckland, NZ · Aug 2026 – Present',
      description: 'Inspect shared fleet assets, record their condition and report faults for follow-up.',
    },
    {
      tone: 'cyan',
      title: 'Operations Associate / Transport Operations Management Lead Proxy',
      organisation: 'Amazon UK',
      detail: 'Leeds, UK · Sep 2023 – Feb 2026',
      description: 'Troubleshot operational systems and handheld devices, logged exceptions and escalated unresolved issues. Built an Excel and Teams shift handover that reduced lookup time from about 15 minutes to under three.',
    },
    {
      tone: 'green',
      title: 'Full Stack Developer',
      organisation: 'Tashi InfoComm Limited',
      detail: 'Thimphu, Bhutan · Jun 2021 – Oct 2022',
      description: 'Investigated production web and API faults using browser network traces, HTTP responses and Node.js logs. Built Angular and Node.js applications backed by MongoDB, added server-side validation and role-based access controls, and verified fixes with Postman and Linux post-release checks.',
    },
    {
      tone: 'slate',
      title: 'Junior Software Engineer',
      organisation: 'SELISE Digital Platforms',
      detail: 'Thimphu, Bhutan · May 2020 – May 2021',
      description: 'Developed Angular components and integrated REST APIs. Reproduced defects, documented findings and verified fixes through regression testing.',
    },
  ];
  readonly education = [
    {
      qualification: 'Leeds Beckett University — MSc Cyber Security (Distinction)',
      detail: 'England · Oct 2025',
    },
    {
      qualification: 'Sherubtse College, Royal University of Bhutan — BSc Physics',
      detail: 'Bhutan · Dec 2020',
    },
  ];
  readonly quickCommands = ['help', 'whoami', 'certs', 'skills', 'labs', 'status', 'contact', 'clear'];
  readonly menuOpen = signal(false);
  readonly reducedMotion = signal(true);
  readonly motionPaused = signal(false);
  readonly motionEnabled = computed(() => !this.reducedMotion() && !this.motionPaused());
  private readonly networkCanvas = viewChild<ElementRef<HTMLCanvasElement>>('networkCanvas');
  private readonly revealTargets = viewChildren<ElementRef<HTMLElement>>('reveal');
  private readonly revealed = new WeakSet<HTMLElement>();
  private readonly http = inject(HttpClient);
  readonly selectedProject = signal<Project | null>(null);
  private projectBackdropPressed = false;
  readonly terminalHistory = signal<(TerminalResult & { id: number; command: string })[]>([]);
  private readonly commandHistory: string[] = [];
  private historyIndex = 0;
  private historyDraft = '';
  private nextCommandId = 0;

  readonly filters: { id: Category; label: string }[] = [
    { id: 'all', label: 'All projects' },
    { id: 'cybersecurity', label: 'Cybersecurity' },
    { id: 'web', label: 'Web development' },
  ];
  readonly selectedCategory = signal<Category>('all');
  readonly catalogue = signal<Project[]>(projects);
  readonly visibleProjects = computed(() => {
    const category = this.selectedCategory();
    return this.catalogue().filter((project) => category === 'all' || project.category === category);
  });

  private readonly terminalCommands: ReadonlyMap<string, TerminalCommand> = new Map<string, TerminalCommand>([
    ['help', {
      description: 'List commands and keyboard shortcuts.',
      run: () => ({
        response: Array.from(this.terminalCommands, ([name, command]) =>
          `${command.usage ?? name} — ${command.description}`,
        ).join('\n') + '\n\nEnter runs a command. ↑ and ↓ recall commands. Tab completes a unique match.',
      }),
    }],
    ['whoami', {
      description: 'Introduce Sangay.',
      run: () => ({ response: 'Sangay Thinley (codecZeus). Web developer and cybersecurity analyst based in Auckland, New Zealand.' }),
    }],
    ['certs', {
      description: 'Show certifications and degrees.',
      run: () => ({ response: 'CompTIA CySA+\nMSc Cyber Security (Distinction), Leeds Beckett University\nBSc Physics, Sherubtse College' }),
    }],
    ['skills', {
      description: 'Show the tech stack.',
      run: () => ({ response: this.stack.map((group) => group.title + ': ' + group.tools.join(', ')).join('\n') }),
    }],
    ['projects', {
      usage: 'projects [web|cyber]',
      description: 'List all projects or filter by topic.',
      run: (topic) => this.listTerminalProjects(topic.toLowerCase()),
    }],
    ['labs', {
      description: 'Shortcut for projects.',
      run: () => this.listTerminalProjects(''),
    }],
    ['status', {
      description: 'Show location and availability.',
      run: () => ({ response: 'Available in Auckland, New Zealand. Open to cybersecurity, SOC and web development roles.' }),
    }],
    ['experience', {
      description: 'List roles and employers.',
      run: () => ({ response: this.experience.map((entry) => `${entry.title} — ${entry.organisation}`).join('\n') }),
    }],
    ['education', {
      description: 'List degrees and completion dates.',
      run: () => ({ response: this.education.map((entry) => `${entry.qualification} | ${entry.detail}`).join('\n') }),
    }],
    ['contact', {
      description: 'Show how to get in touch.',
      run: () => ({ response: 'Use the GitHub, LinkedIn or Email button in Get in Touch. Run open contact to jump there.' }),
    }],
    ['open', {
      usage: 'open <section>',
      description: 'Jump to about, projects, stack, experience, blog or contact.',
      run: (section) => this.openTerminalSection(section.toLowerCase()),
    }],
    ['google', {
      usage: 'google <query>',
      description: 'Show Google search results in the terminal.',
      run: (query) => query
        ? this.searchGoogle(query)
        : { response: 'Usage: google <query>\nExample: google SOC analyst jobs in Auckland', error: true },
    }],
    ['history', {
      description: 'Show recent commands.',
      run: () => ({ response: this.commandHistory.slice(-12).join('\n') }),
    }],
    ['clear', {
      description: 'Clear the terminal output.',
      run: () => {
        this.terminalHistory.set([]);
        return undefined;
      },
    }],
  ]);

  toggleMotion(): void {
    const paused = !this.motionPaused();
    this.motionPaused.set(paused);
    try {
      localStorage.setItem(motionPreferenceKey, String(paused));
    } catch {
      // The in-page setting still works when storage is blocked.
    }
  }

  openProject(project: Project, dialog: HTMLDialogElement, trigger: HTMLButtonElement): void {
    this.projectBackdropPressed = false;
    trigger.focus({ preventScroll: true });
    this.selectedProject.set(project);
    dialog.showModal();
  }

  handleProjectBackdrop(event: MouseEvent, dialog: HTMLDialogElement): void {
    // Older browsers ignore the dialog's closedby attribute.
    if ('closedBy' in dialog) return;

    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    const onBackdrop = event.target === dialog && (
      event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom
    );

    if (event.type === 'pointerdown') {
      this.projectBackdropPressed = event.button === 0 && onBackdrop;
      return;
    }

    const dismiss = this.projectBackdropPressed && onBackdrop;
    this.projectBackdropPressed = false;
    if (dismiss) dialog.close();
  }

  submitCommand(event: Event, input: HTMLInputElement, output: HTMLElement): void {
    event.preventDefault();
    this.runCommand(input.value, output);
    input.value = '';
  }

  runCommand(rawCommand: string, output: HTMLElement): void {
    const command = rawCommand.trim();
    if (!command) return;

    this.commandHistory.push(command);
    if (this.commandHistory.length > 50) this.commandHistory.shift();
    this.resetHistoryCursor();

    const [name] = command.split(/\s+/, 1);
    const handler = this.terminalCommands.get(name.toLowerCase());
    const result = handler
      ? handler.run(command.slice(name.length).trimStart())
      : { response: 'Unknown command. Type help to see what you can run.', error: true };

    if (result) {
      const id = this.nextCommandId++;
      const waiting = result instanceof Promise;
      const entry = { id, command, ...(waiting ? { response: 'Searching Google…' } : result) };
      this.terminalHistory.update((history) => [...history.slice(-49), entry]);

      if (waiting) {
        void result.then((reply) => {
          const followOutput = this.terminalHistory().at(-1)?.id === id
            && output.scrollHeight - output.clientHeight - output.scrollTop <= 16;
          this.terminalHistory.update((history) => history.map((item) => item.id === id ? { id, command, ...reply } : item));
          if (followOutput) this.scrollTerminalToLatest(output);
        });
      }
    }
    this.scrollTerminalToLatest(output);
  }

  private scrollTerminalToLatest(output: HTMLElement): void {
    requestAnimationFrame(() => {
      const lastEntry = output.querySelector<HTMLElement>('.terminal-entry:last-child');
      // Keep the start of long replies such as help in view.
      output.scrollTop = lastEntry ? lastEntry.offsetTop - 12 : 0;
    });
  }

  private async searchGoogle(query: string): Promise<TerminalResult> {
    try {
      const { results } = await firstValueFrom(this.http.get<{ results: WebResult[] }>('/api/search', {
        params: { q: query },
        timeout: 10_000,
      }));
      return { response: results.length ? 'Google results' : 'No matching results.', results };
    } catch (error) {
      const message = error instanceof HttpErrorResponse && typeof error.error?.error === 'string'
        ? error.error.error
        : 'Google search is temporarily unavailable.';
      return { response: message, error: true };
    }
  }

  resetHistoryCursor(): void {
    this.historyIndex = this.commandHistory.length;
    this.historyDraft = '';
  }

  handleTerminalKey(event: KeyboardEvent, input: HTMLInputElement): void {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    if (event.key === 'Tab') {
      const prefix = input.value.trimStart().toLowerCase();
      if (!prefix) return;
      const candidates = prefix.startsWith('open ')
        ? this.navigation.map((link) => 'open ' + link.id)
        : Array.from(this.terminalCommands.keys());
      const matches = candidates.filter((candidate) => candidate.startsWith(prefix));
      if (matches.length === 1 && input.value !== matches[0]) {
        event.preventDefault();
        input.value = matches[0];
        this.resetHistoryCursor();
      }
      return;
    }

    if (!this.commandHistory.length || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
    event.preventDefault();
    if (this.historyIndex === this.commandHistory.length) this.historyDraft = input.value;
    const step = event.key === 'ArrowUp' ? -1 : 1;
    this.historyIndex = Math.max(0, Math.min(this.commandHistory.length, this.historyIndex + step));
    input.value = this.commandHistory[this.historyIndex] ?? this.historyDraft;
  }

  private listTerminalProjects(topic: string): TerminalResult {
    if (topic && topic !== 'web' && topic !== 'cyber') {
      return { response: 'Usage: projects [web|cyber]', error: true };
    }
    const category = topic === 'cyber' ? 'cybersecurity' : topic;
    const titles = this.catalogue()
      .filter((project) => !category || project.category === category)
      .map((project) => '• ' + project.title);
    return { response: titles.join('\n') || 'No projects in this category.' };
  }

  private openTerminalSection(sectionId: string): TerminalResult {
    const section = this.navigation.find((link) => link.id === sectionId);
    const target = section && document.getElementById(section.id);
    if (!target) {
      return { response: 'Usage: open <' + this.navigation.map((link) => link.id).join('|') + '>', error: true };
    }
    if (location.hash !== '#' + sectionId) history.pushState(null, '', '#' + sectionId);
    target.focus({ preventScroll: true });
    target.scrollIntoView();
    return { response: 'Opened ' + section.label + '.' };
  }

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
      const syncPreference = () => this.reducedMotion.set(preference.matches);
      try {
        this.motionPaused.set(localStorage.getItem(motionPreferenceKey) === 'true');
      } catch {
        // A blocked storage read uses the system preference alone.
      }
      syncPreference();
      preference.addEventListener('change', syncPreference);
      destroyRef.onDestroy(() => preference.removeEventListener('change', syncPreference));
    });

    effect((onCleanup) => {
      const canvas = this.networkCanvas()?.nativeElement;
      if (canvas && this.motionEnabled()) onCleanup(animateNetwork(canvas));
    });

    effect((onCleanup) => {
      if (!this.motionEnabled() || typeof IntersectionObserver === 'undefined') return;

      const animations = new Set<Animation>();
      const observer = new IntersectionObserver((entries) => {
        if (!this.motionEnabled()) return;

        let delay = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting || !(entry.target instanceof HTMLElement)) continue;

          const element = entry.target;
          observer.unobserve(element);
          this.revealed.add(element);
          const animation = element.animate(
            [{ opacity: 0.5, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }],
            { duration: 440, delay, easing: 'cubic-bezier(.2,.75,.25,1)', fill: 'backwards' },
          );
          animations.add(animation);
          animation.finished.then(() => animations.delete(animation), () => animations.delete(animation));
          delay = Math.min(delay + 45, 135);
        }
      }, { threshold: 0.12 });

      for (const target of this.revealTargets()) {
        if (!this.revealed.has(target.nativeElement)) observer.observe(target.nativeElement);
      }
      onCleanup(() => {
        observer.disconnect();
        for (const animation of animations) animation.cancel();
      });
    });

    // Keep the bundled catalogue available if the API is temporarily unreachable.
    this.http.get<Project[]>('/api/projects').subscribe({
      next: (catalogue) => this.catalogue.set(catalogue),
      error: () => {},
    });
  }
}
