import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import projects from '../projects.json';

type Category = 'all' | 'cybersecurity' | 'web';
type Project = (typeof projects)[number];

@Component({
  selector: 'portfolio-root',
  templateUrl: './portfolio.html',
})
export class Portfolio {
  readonly navigation = [
    { id: 'about', label: 'About' },
    { id: 'projects', label: 'Labs & Projects' },
    { id: 'stack', label: 'Tech Stack' },
    { id: 'experience', label: 'Experience' },
    { id: 'contact', label: 'Contact' },
  ];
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
    { tone: 'cyan', title: 'Transport Operations Management Lead', organisation: 'Amazon', detail: 'Leeds, UK', description: 'Coordinated yard and dock activity, documented operational incidents and escalations, and communicated with drivers, carriers and shift teams.' },
    { tone: 'green', title: 'MSc in Cybersecurity', organisation: 'Leeds Beckett University', detail: 'Oct 2025', description: 'Studied network defence, incident response and digital forensics. Evaluated XGBoost for network intrusion detection using the CIC-IDS2017 dataset.' },
    { tone: 'slate', title: 'Technical and Telecom Operations', organisation: 'TashiCell', detail: 'Bhutan', description: 'Worked in telecommunications operations and gained experience in technical troubleshooting.' },
    { tone: 'slate', title: 'BSc in Physics', organisation: 'Sherubtse College', detail: 'Jul 2020', description: 'Built a foundation in quantitative analysis and scientific problem-solving.' },
  ];
  readonly commands = ['whoami', 'certs', 'skills', 'labs', 'contact', 'clear'];
  readonly menuOpen = signal(false);
  readonly selectedProject = signal<Project | null>(null);
  readonly terminalHistory = signal<{ id: number; command: string; response: string }[]>([]);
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

  openProject(project: Project, dialog: HTMLDialogElement): void {
    this.selectedProject.set(project);
    dialog.showModal();
  }

  submitCommand(event: Event, input: HTMLInputElement, output: HTMLElement): void {
    event.preventDefault();
    this.runCommand(input.value, output);
    input.value = '';
  }

  runCommand(rawCommand: string, output: HTMLElement): void {
    const command = rawCommand.trim().toLowerCase();
    if (!command) return;

    if (command === 'clear') {
      this.terminalHistory.set([]);
      output.scrollTop = 0;
      return;
    }

    const responses = new Map([
      ['whoami', 'Sangay Thinley (codecZeus). Web developer and cybersecurity analyst based in Auckland, New Zealand.'],
      ['certs', 'CompTIA CySA+\nMSc in Cybersecurity, Leeds Beckett University\nBSc in Physics, Sherubtse College'],
      ['skills', this.stack.map((group) => group.title + ': ' + group.tools.join(', ')).join('\n')],
      ['labs', this.catalogue().map((project) => '• ' + project.title).join('\n')],
      ['contact', 'Use the GitHub, LinkedIn or Email button in Get in Touch.\nLocation: Auckland, New Zealand'],
    ]);
    const response = responses.get(command) ?? 'Unknown command. Try ' + this.commands.join(', ') + '.';
    const id = this.nextCommandId++;
    this.terminalHistory.update((history) => [...history.slice(-49), { id, command, response }]);
    requestAnimationFrame(() => { output.scrollTop = output.scrollHeight; });
  }

  constructor() {
    // Keep the bundled catalogue available if the API is temporarily unreachable.
    inject(HttpClient).get<Project[]>('/api/projects').subscribe({
      next: (catalogue) => this.catalogue.set(catalogue),
      error: () => {},
    });
  }
}
