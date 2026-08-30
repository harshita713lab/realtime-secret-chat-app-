import React, { useState } from 'react';
import { BookOpen, Code2, Search, Lock, Terminal, Cpu, CheckCircle2, ChevronRight, Layers, FileCode, Star } from 'lucide-react';

const DSA_TOPICS = [
  {
    id: 'arrays',
    title: 'Array & Two Pointers',
    level: 'Beginner to Advanced',
    desc: 'Sliding window techniques, Kadane Algorithm, 3Sum, and prefix sums.',
    code: `// Kadane's Algorithm for Maximum Subarray Sum
int maxSubArray(vector<int>& nums) {
    int maxSum = nums[0], currSum = 0;
    for (int num : nums) {
        currSum = max(num, currSum + num);
        maxSum = max(maxSum, currSum);
    }
    return maxSum;
}`
  },
  {
    id: 'binary-search',
    title: 'Binary Search & Space Reduction',
    level: 'Medium',
    desc: 'Binary search on answer space, rotated sorted arrays, and lower/upper bound implementation.',
    code: `// Binary Search in Rotated Sorted Array
int search(vector<int>& nums, int target) {
    int low = 0, high = nums.size() - 1;
    while (low <= high) {
        int mid = low + (high - low) / 2;
        if (nums[mid] == target) return mid;
        if (nums[low] <= nums[mid]) {
            if (target >= nums[low] && target < nums[mid]) high = mid - 1;
            else low = mid + 1;
        } else {
            if (target > nums[mid] && target <= nums[high]) low = mid + 1;
            else high = mid - 1;
        }
    }
    return -1;
}`
  },
  {
    id: 'trees',
    title: 'Binary Trees & Graph BFS/DFS',
    level: 'Medium / Hard',
    desc: 'Lowest Common Ancestor, Topological Sorting, Dijkstra, and Tree Diameter.',
    code: `// Lowest Common Ancestor (LCA) in Binary Tree
TreeNode* lowestCommonAncestor(TreeNode* root, TreeNode* p, TreeNode* q) {
    if (!root || root == p || root == q) return root;
    TreeNode* left = lowestCommonAncestor(root->left, p, q);
    TreeNode* right = lowestCommonAncestor(root->right, p, q);
    if (left && right) return root;
    return left ? left : right;
}`
  },
  {
    id: 'dp',
    title: 'Dynamic Programming & Memoization',
    level: 'Hard',
    desc: 'Knapsack 0/1, Longest Common Subsequence, Edit Distance, and Bitmask DP.',
    code: `// Longest Common Subsequence (LCS)
int longestCommonSubsequence(string text1, string text2) {
    int m = text1.size(), n = text2.size();
    vector<vector<int>> dp(m + 1, vector<int>(n + 1, 0));
    for (int i = 1; i <= m; i++) {
        for (int j = 1; j <= n; j++) {
            if (text1[i-1] == text2[j-1]) dp[i][j] = 1 + dp[i-1][j-1];
            else dp[i][j] = max(dp[i-1][j], dp[i][j-1]);
        }
    }
    return dp[m][n];
}`
  }
];

export default function DsaNotesCover({ onUnlockSecretRoom }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTopic, setSelectedTopic] = useState(DSA_TOPICS[0]);

  const filteredTopics = DSA_TOPICS.filter(
    (t) =>
      t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.desc.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="dsa-cover-container">
      {/* Cover Navbar */}
      <nav className="dsa-navbar">
        <div className="dsa-brand" style={{ minWidth: 0 }}>
          <BookOpen className="dsa-brand-icon" size={24} style={{ flexShrink: 0 }} />
          <div style={{ minWidth: 0, overflow: 'hidden' }}>
            <span className="dsa-brand-title">AlgoVault</span>
            <span className="dsa-brand-sub" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>DSA CheatSheets & Code Notes</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
          <button className="btn-secret-unlock" onClick={onUnlockSecretRoom}>
            <Lock size={15} />
            <span>Join Study Lounge</span>
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="dsa-hero">
        <div className="hero-badge">
          <Terminal size={14} />
          <span>Data Structures & Algorithms Repository 2026</span>
        </div>
        <h1 className="hero-title">Master Coding Interviews & Computer Science Core</h1>
        <p className="hero-subtitle">
          Interactive notes, time complexity breakdowns, C++/Java/Python implementations, and secret study discussion rooms.
        </p>

        {/* Search Bar */}
        <div className="dsa-search-wrapper">
          <Search size={20} style={{ color: 'var(--text-muted)' }} />
          <input
            type="text"
            className="dsa-search-input"
            placeholder="Search algorithms (e.g. Binary Search, Dynamic Programming, Trees)..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </header>

      {/* Main Notes Content */}
      <section className="dsa-content-grid">
        {/* Left Topics List */}
        <div className="topics-sidebar">
          <h3 className="section-title">
            <Layers size={18} />
            Study Modules
          </h3>
          <div className="topics-list">
            {filteredTopics.map((topic) => (
              <div
                key={topic.id}
                className={`topic-card ${selectedTopic.id === topic.id ? 'active' : ''}`}
                onClick={() => setSelectedTopic(topic)}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="topic-level">{topic.level}</span>
                  <ChevronRight size={16} />
                </div>
                <h4 className="topic-title">{topic.title}</h4>
                <p className="topic-desc">{topic.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right Code Viewer */}
        <div className="code-viewer-panel">
          <div className="code-viewer-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileCode size={18} style={{ color: 'var(--accent-primary)' }} />
              <span style={{ fontWeight: 700 }}>{selectedTopic.title} — Reference Implementation</span>
            </div>
            <span className="badge-cpp">C++20</span>
          </div>

          <div className="code-block-body">
            <pre><code>{selectedTopic.code}</code></pre>
          </div>

          <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--bg-input)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              <CheckCircle2 size={16} style={{ color: '#22c55e' }} />
              <span>Verified O(N) / O(log N) Time Complexity & Clean Memory Footprint</span>
            </div>
            <button className="btn-secret-unlock" onClick={onUnlockSecretRoom} style={{ padding: '6px 14px', fontSize: '0.825rem' }}>
              <Lock size={14} />
              Open Secret Discussion
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
