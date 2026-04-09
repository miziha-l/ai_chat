export const MOCK_KNOWLEDGE_BASE = [
  {
    title: 'AI Platform Guidelines',
    content: 'The AI platform requires all agent interactions to be logged securely. It supports multi-turn conversations, RAG, and Skills.',
  },
  {
    title: 'Employee Handbook - Leave Policy',
    content: 'Employees are entitled to 20 days of paid time off per year. Sick leave is unlimited but requires a medical certificate for more than 3 consecutive days.',
  },
  {
    title: 'Company Project - Project Phoenix',
    content: 'Project Phoenix is our next-generation AI tool that aims to revolutionize customer support using advanced LLMs and context-aware RAG pipelines.',
  },
  {
    title: 'IT Support - Reset Password',
    content: 'To reset your company password, visit the internal IT portal at it.company.internal and follow the instructions under "Password Reset".',
  }
];

export const retrieveKnowledge = async (query: string): Promise<string> => {
  // Simple mock retrieval based on keyword matching
  const keywords = query.toLowerCase().split(' ').filter(word => word.length > 3);
  
  const results = MOCK_KNOWLEDGE_BASE.filter(doc => {
    const text = (doc.title + ' ' + doc.content).toLowerCase();
    return keywords.some(keyword => text.includes(keyword));
  });

  if (results.length === 0) {
    return '';
  }

  const context = results.map(doc => `[Title: ${doc.title}]\n${doc.content}`).join('\n\n');
  return context;
};
