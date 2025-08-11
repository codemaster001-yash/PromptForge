document.addEventListener('DOMContentLoaded', () => {
    // --- STATE AND GLOBAL VARIABLES ---
    const state = {
        currentWork: null, currentWorkflow: null, currentTemplateId: null,
        templates: [], works: [], workflows: [], allTemplatesForLibrary: [],
        tags: new Set(),
        workflowNodes: [],
        draggingNode: { element: null, offsetX: 0, offsetY: 0 },
    };

    // --- ELEMENT SELECTORS ---
    const getEl = id => document.getElementById(id);
    const sidebar = getEl('sidebar');
    const mainContent = getEl('main-content');
    const quitAppBtn = getEl('quit-app-btn');
    const worksListNav = getEl('works-list-nav');
    const addWorkBtn = getEl('add-work-btn');
    const workflowsListNav = getEl('workflows-list-nav');
    const addWorkflowBtn = getEl('add-workflow-btn');
    const settingsBtn = getEl('settings-btn');
    const workTitleDisplay = getEl('work-title-display');
    const templatesContainer = getEl('templates-container');
    const createNewTemplateBtn = getEl('create-new-template-btn');
    const editorTitle = getEl('editor-title');
    const templateForm = getEl('template-form');
    const templateIdInput = getEl('template-id-input');
    const templateNameInput = getEl('template-name');
    const templateContentInput = getEl('template-content');
    const variablesList = getEl('variables-list');
    const addVariableBtn = getEl('add-variable-btn');
    const cancelEditBtn = getEl('cancel-edit-btn');
    const tagInputContainer = getEl('tag-input-container');
    const tagSearchInput = getEl('tag-search-input');
    const backToTemplatesBtn = getEl('back-to-templates-btn');
    const downloadTemplateBtn = getEl('download-template-btn');
    const generatorTemplateName = getEl('generator-template-name');
    const generatorTemplateText = getEl('generator-template-text');
    const variableInputForm = getEl('variable-input-form');
    const finalPromptContainer = getEl('final-prompt-container');
    const finalPromptOutput = getEl('final-prompt-output');
    const enhanceBtn = getEl('enhance-btn');
    const runBtn = getEl('run-btn');
    const settingsForm = getEl('settings-form');
    const apiKeyInput = getEl('api-key-input');
    const workflowEditorView = getEl('workflow-editor-view');
    const workflowCanvas = getEl('workflow-canvas');
    const workflowTemplateLibraryList = getEl('workflow-library-list');
    const workflowTitleDisplay = getEl('workflow-title-display');
    const saveWorkflowBtn = getEl('save-workflow-btn');
    const toast = getEl('toast-notification');

    // --- API & HELPERS ---
    async function apiCall(url, options = {}) {
        options.headers = { 'Content-Type': 'application/json', ...options.headers };
        try {
            const response = await fetch(url, options);
            if (response.status === 204) return null;
            const resJson = await response.json();
            if (!response.ok) throw new Error(resJson.message || resJson.error || `HTTP error! Status: ${response.status}`);
            return resJson;
        } catch (error) {
            showToast(error.message, true);
            throw error;
        }
    }

    function showView(viewName) {
        document.querySelectorAll('#main-content > .view').forEach(v => v.classList.remove('active-view'));
        const view = getEl(viewName);
        if (view) view.classList.add('active-view');
    }

    function showToast(message, isError = false) {
        toast.textContent = message;
        toast.className = 'show' + (isError ? ' error' : '');
        setTimeout(() => toast.className = toast.className.replace('show', ''), 4000);
    }

    // --- RENDER FUNCTIONS ---
    function renderSidebar() {
        worksListNav.innerHTML = state.works.map(w => `<li><a href="#" data-nav-type="work" data-id="${w.name}" class="${state.currentWork === w.name ? 'active' : ''}"><span>${w.name.replace(/_/g, ' ')}</span><button class="btn-icon delete-work-btn" data-id="${w.name}" title="Delete Workspace">×</button></a></li>`).join('');
        workflowsListNav.innerHTML = state.workflows.map(wf => `<li><a href="#" data-nav-type="workflow" data-id="${wf.id}" class="${state.currentWorkflow === wf.id ? 'active' : ''}"><span>${wf.name}</span><button class="btn-icon delete-workflow-btn" data-id="${wf.id}" title="Delete Workflow">×</button></a></li>`).join('');
    }

    function renderTemplateList(filteredTemplates) {
        const templatesToRender = filteredTemplates || state.templates;
        workTitleDisplay.textContent = state.currentWork.replace(/_/g, ' ');
        templatesContainer.innerHTML = templatesToRender.length ? templatesToRender.map(t => `
            <div class="template-card" data-template-id="${t.id}" data-action="generate">
                <div class="template-card-header">
                    <div class="template-info"><h3>${t.name}</h3></div>
                    <div class="template-actions">
                        <button class="btn-icon-sm edit-template-btn" data-action="edit" title="Edit Template"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M15.502 1.94a.5.5 0 0 1 0 .706L14.459 3.69l-2-2L13.502.646a.5.5 0 0 1 .707 0l1.293 1.293zm-1.75 2.456-2-2L4.939 9.21a.5.5 0 0 0-.121.196l-.805 2.414a.25.25 0 0 0 .316.316l2.414-.805a.5.5 0 0 0 .196-.12l6.813-6.814z"/><path fill-rule="evenodd" d="M1 13.5A1.5 1.5 0 0 0 2.5 15h11a1.5 1.5 0 0 0 1.5-1.5v-6a.5.5 0 0 0-1 0v6a.5.5 0 0 1-.5.5h-11a.5.5 0 0 1-.5-.5v-11a.5.5 0 0 1 .5-.5H9a.5.5 0 0 0 0-1H2.5A1.5 1.5 0 0 0 1 2.5v11z"/></svg></button>
                        <button class="btn-icon-sm delete-template-btn" data-action="delete" title="Delete Template"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16"><path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z"/><path fill-rule="evenodd" d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"/></svg></button>
                    </div>
                </div>
                <div class="template-tags-container">${(t.tags || []).map(tag => `<span class="tag-pill">${tag}</span>`).join('')}</div>
            </div>`).join('') : `<div class="card" style="text-align: center;"><p>No templates found matching your search.</p></div>`;
        showView('template-list-view');
    }

    function renderTemplateEditor(template = null) {
        templateForm.reset();
        variablesList.innerHTML = '';
        state.currentTemplateId = template?.id || null;
        templateIdInput.value = template?.id || '';
        editorTitle.textContent = template ? 'Edit Template' : 'Create New Template';
        templateNameInput.value = template?.name || '';
        templateContentInput.value = template?.template || '';
        state.tags = new Set(template?.tags || []);
        if (template?.variables) {
            template.variables.forEach(addVariableInput);
        }
        renderTags();
        showView('template-editor-view');
    }

    function addVariableInput(variable = {}) {
        const div = document.createElement('div');
        div.className = 'variable-item';
        const varType = variable.type || 'text';
        div.innerHTML = `<input type="text" class="variable-name" placeholder="Variable Name" value="${variable.name || ''}" required>
            <select class="variable-type"><option value="text" ${varType === 'text' ? 'selected' : ''}>Text</option><option value="choice" ${varType === 'choice' ? 'selected' : ''}>Choice</option></select>
            <div class="variable-options" style="display: ${varType === 'choice' ? 'block' : 'none'};"><input type="text" class="variable-options-input" placeholder="Comma-separated choices" value="${(variable.options || []).join(', ')}"></div>
            <button type="button" class="remove-variable-btn" title="Remove Variable">×</button>`;
        variablesList.appendChild(div);
    }

    function renderTags() {
        tagInputContainer.innerHTML = '';
        state.tags.forEach(tag => {
            const tagPill = document.createElement('span');
            tagPill.className = 'tag-pill';
            tagPill.innerHTML = `${tag} <button type="button" data-tag-remove="${tag}" title="Remove tag">×</button>`;
            tagInputContainer.appendChild(tagPill);
        });
        const input = document.createElement('input');
        input.type = 'text';
        input.placeholder = state.tags.size === 0 ? 'Add tags...' : '';
        tagInputContainer.appendChild(input);
        input.focus();
    }

    function renderGeneratorView(template) {
        state.currentTemplateId = template.id;
        generatorTemplateName.textContent = template.name;
        generatorTemplateText.textContent = template.template;
        variableInputForm.innerHTML = '';
        getEl('collapsible-template').classList.remove('collapsed');
        (template.variables || []).forEach(variable => {
            const formGroup = document.createElement('div');
            formGroup.className = 'form-group';
            const inputId = `var-${variable.name}`;
            let inputHtml = `<label for="${inputId}">${variable.name.replace(/_/g, ' ')}</label>`;
            if (variable.type === 'choice' && variable.options) {
                inputHtml += `<select id="${inputId}" name="${variable.name}" class="variable-input">${variable.options.map(opt => `<option value="${opt}">${opt}</option>`).join('')}</select>`;
            } else {
                inputHtml += `<textarea id="${inputId}" name="${variable.name}" rows="2" class="variable-input"></textarea>`;
            }
            formGroup.innerHTML = inputHtml;
            variableInputForm.appendChild(formGroup);
        });
        getEl('run-response-container').style.display = 'none';
        getEl('enhanced-prompt-container').style.display = 'none';
        updateFinalPrompt();
        showView('template-generator-view');
    }

    function updateFinalPrompt() {
        const template = state.templates.find(t => t.id === state.currentTemplateId) || state.allTemplatesForLibrary.find(t => t.id === state.currentTemplateId);
        if (!template) return;
        let promptText = template.template;
        variableInputForm.querySelectorAll('.variable-input').forEach(input => {
            promptText = promptText.replace(new RegExp(`\\{${input.name}\\}`, 'g'), input.value);
        });
        finalPromptOutput.value = promptText;
        const hasPrompt = promptText.trim().length > 0;
        finalPromptContainer.style.display = hasPrompt ? 'block' : 'none';
        enhanceBtn.disabled = !hasPrompt;
        runBtn.disabled = !hasPrompt;
    }

    function renderWorkflowEditor(workflow) {
        state.currentWorkflow = workflow.id;
        workflowTitleDisplay.textContent = workflow.name;
        state.workflowNodes = workflow.nodes || [];
        
        workflowTemplateLibraryList.innerHTML = state.allTemplatesForLibrary
            .map(t => `<div class="workflow-library-item" draggable="true" data-template-id="${t.id}"><h4>${t.name}</h4><p>${t.workCategory.replace(/_/g, ' ')}</p></div>`).join('');
            
        workflowCanvas.innerHTML = '';
        state.workflowNodes.forEach(node => renderNodeOnCanvas(node));
        
        showView('workflow-editor-view');
    }

    function renderNodeOnCanvas(node) {
        const nodeEl = document.createElement('div');
        nodeEl.className = 'workflow-node';
        nodeEl.dataset.nodeId = node.id;
        nodeEl.style.left = `${node.position.x}px`;
        nodeEl.style.top = `${node.position.y}px`;

        const template = state.allTemplatesForLibrary.find(t => t.id === node.templateId);
        if (!template) {
            console.error(`Template not found for node: ${node.templateId}`);
            return;
        }

        nodeEl.innerHTML = `<div class="node-header">${template.name}</div><div class="node-body">${(template.variables || []).map(v => `<div class="node-variable"><strong>IN:</strong> ${v.name}</div>`).join('')}<div class="node-variable"><strong>OUT:</strong> Full Response</div></div>`;
        workflowCanvas.appendChild(nodeEl);
    }

    // --- DATA LOADING ---
    async function loadInitialData() {
        try {
            [state.works, state.workflows, state.allTemplatesForLibrary] = await Promise.all([apiCall('/api/works'), apiCall('/api/workflows'), apiCall('/api/works/all-templates')]);
            renderSidebar();
        } catch (error) {
            showToast("Failed to load initial workspace data. Please check the server.", true);
        }
    }

    async function loadTemplatesForWork(workName) {
        tagSearchInput.value = '';
        try {
            state.templates = await apiCall(`/api/works/${workName}/templates`);
            state.currentWork = workName;
            renderTemplateList();
        } catch (error) {
            showToast(`Could not load templates for ${workName}.`, true);
            state.templates = [];
            state.currentWork = workName;
            renderTemplateList();
        }
    }

    async function loadSettings() {
        try {
            const settings = await apiCall('/api/settings');
            apiKeyInput.value = settings.gemini_api_key || '';
        } catch (error) {
            showToast("Could not load settings.", true);
        }
    }

    // --- INITIALIZATION ---
    async function init() {
        // --- EVENT LISTENERS ---

        // Sidebar event delegation
        sidebar.addEventListener('click', async (e) => {
            const target = e.target;
            const collapsibleTrigger = target.closest('.collapsible-trigger');
            const navLink = target.closest('a[data-nav-type]');
            const deleteWorkBtn = target.closest('.delete-work-btn');
            const deleteWorkflowBtn = target.closest('.delete-workflow-btn');

            if (collapsibleTrigger) {
                collapsibleTrigger.parentElement.classList.toggle('collapsed');
                return;
            }
            if (deleteWorkBtn) {
                e.stopPropagation(); e.preventDefault();
                const workName = deleteWorkBtn.dataset.id;
                if (confirm(`Delete workspace "${workName.replace(/_/g, ' ')}"? This cannot be undone.`)) {
                    await apiCall(`/api/works/${workName}`, { method: 'DELETE' });
                    if (state.currentWork === workName) { state.currentWork = null; showView('welcome-view'); }
                    await loadInitialData();
                }
                return;
            }
            if (deleteWorkflowBtn) {
                e.stopPropagation(); e.preventDefault();
                const workflowId = deleteWorkflowBtn.dataset.id;
                const workflow = state.workflows.find(w => w.id === workflowId);
                if (confirm(`Delete workflow "${workflow.name}"? This cannot be undone.`)) {
                    await apiCall(`/api/workflows/${workflowId}`, { method: 'DELETE' });
                    if (state.currentWorkflow === workflowId) { state.currentWorkflow = null; showView('welcome-view'); }
                    await loadInitialData();
                }
                return;
            }
            if (navLink) {
                e.preventDefault();
                const { navType, id } = navLink.dataset;
                document.querySelectorAll('#sidebar a').forEach(a => a.classList.remove('active'));
                navLink.classList.add('active');
                if (navType === 'work') {
                    state.currentWorkflow = null;
                    await loadTemplatesForWork(id);
                } else if (navType === 'workflow') {
                    state.currentWork = null;
                    const workflow = await apiCall(`/api/workflows/${id}`);
                    renderWorkflowEditor(workflow);
                }
            }
        });

        // Main content event delegation for cards and collapsible headers
        mainContent.addEventListener('click', async (e) => {
            const target = e.target;
            const copyBtn = target.closest('.copy-btn');
            const collapsibleHeader = target.closest('.collapsible-header');
            const cardAction = target.closest('[data-action]');
            const card = target.closest('.template-card');

            if (copyBtn) {
                const targetSelector = copyBtn.dataset.clipboardTarget;
                const textToCopy = document.querySelector(targetSelector)?.value;
                if (textToCopy) {
                    await navigator.clipboard.writeText(textToCopy);
                    showToast('Copied to clipboard!');
                }
                return;
            }
            if (collapsibleHeader) {
                collapsibleHeader.parentElement.classList.toggle('collapsed');
                return;
            }
            if (cardAction && card) {
                e.stopPropagation();
                const { action } = cardAction.dataset;
                const templateId = card.dataset.templateId;
                const template = state.templates.find(t => t.id === templateId);

                if (!template) return;

                if (action === 'edit') renderTemplateEditor(template);
                else if (action === 'delete') {
                    if (confirm(`Delete template "${template.name}"? This cannot be undone.`)) {
                        await apiCall(`/api/works/${state.currentWork}/templates/${template.id}`, { method: 'DELETE' });
                        showToast('Template deleted.');
                        await loadTemplatesForWork(state.currentWork);
                    }
                } else if (action === 'generate') renderGeneratorView(template);
            }
        });

        // Standalone Buttons & Search
        addWorkBtn.addEventListener('click', async () => {
            const name = prompt('Enter a name for the new workspace:');
            if (name?.trim()) { await apiCall('/api/works', { method: 'POST', body: JSON.stringify({ name }) }); await loadInitialData(); }
        });
        addWorkflowBtn.addEventListener('click', async () => {
            const name = prompt('Enter a name for the new workflow:');
            if (name?.trim()) { await apiCall('/api/workflows', { method: 'POST', body: JSON.stringify({ name }) }); await loadInitialData(); }
        });
        settingsBtn.addEventListener('click', () => { loadSettings(); showView('settings-view'); });
        getEl('home-logo-link').addEventListener('click', (e) => { e.preventDefault(); showView('welcome-view'); });
        createNewTemplateBtn.addEventListener('click', () => renderTemplateEditor());
        cancelEditBtn.addEventListener('click', () => loadTemplatesForWork(state.currentWork));
        backToTemplatesBtn.addEventListener('click', () => loadTemplatesForWork(state.currentWork));
        
        quitAppBtn.addEventListener('click', async (e) => {
    e.preventDefault();
    if (confirm('Are you sure you want to quit the application?')) {
        showToast('Shutting down application...');
        quitAppBtn.disabled = true;
        try {
            await apiCall('/api/quit', { method: 'POST' });
        } catch (error) {
            // This error is expected as the server will close the connection
        }
        // Inform the user they can now close the window
        setTimeout(() => {
            document.body.innerHTML = '<div style="text-align:center; padding-top: 5rem; font-size: 1.2rem;">Application has shut down. You can now close this tab.</div>';
        }, 1000);
    }
});

        tagSearchInput.addEventListener('input', () => {
            const query = tagSearchInput.value.toLowerCase().trim();
            let filtered;
            if (query.startsWith('#')) {
                const tagQuery = query.substring(1);
                if (!tagQuery) { renderTemplateList(state.templates); return; }
                filtered = state.templates.filter(template => (template.tags || []).some(tag => tag.toLowerCase().includes(tagQuery)));
            } else {
                filtered = state.templates.filter(template => template.name.toLowerCase().includes(query) || (template.tags || []).some(tag => tag.toLowerCase().includes(query)));
            }
            renderTemplateList(filtered);
        });

            // Settings Form - API Key Saving Logic
    settingsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        await apiCall('/api/settings', {
            method: 'POST',
            body: JSON.stringify({ gemini_api_key: apiKeyInput.value })
        });
        showToast('Settings Saved!');
    });

        // Settings Form - API Key Saving Logic
        settingsForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            await apiCall('/api/settings', { method: 'POST', body: JSON.stringify({ gemini_api_key: apiKeyInput.value }) });
            showToast('Settings Saved!');
        });
        
        // Template Editor
        addVariableBtn.addEventListener('click', () => addVariableInput());
        variablesList.addEventListener('click', e => {
            if (e.target.matches('.remove-variable-btn')) e.target.closest('.variable-item').remove();
            if (e.target.matches('.variable-type')) e.target.closest('.variable-item').querySelector('.variable-options').style.display = e.target.value === 'choice' ? 'block' : 'none';
        });
        
        // Tag Input Logic
        tagInputContainer.addEventListener('click', (e) => {
            if (e.target.dataset.tagRemove) { e.preventDefault(); state.tags.delete(e.target.dataset.tagRemove); renderTags(); return; }
            tagInputContainer.querySelector('input')?.focus();
        });
        tagInputContainer.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.target.matches('input')) {
                e.preventDefault();
                const input = e.target; const tag = input.value.trim();
                if (tag) { state.tags.add(tag); renderTags(); }
            }
        });

        templateForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = templateNameInput.value.trim();
            const templateContent = templateContentInput.value.trim();
            if (!name || !templateContent) return showToast('Template Name and Content are required.', true);
            const isUpdate = !!templateIdInput.value;
            const id = isUpdate ? templateIdInput.value : name.replace(/\s+/g, '_');
            const templateData = { name, template: templateContent, variables: Array.from(variablesList.querySelectorAll('.variable-item')).map(item => { const varName = item.querySelector('.variable-name').value.trim(); if (!varName) return null; const varType = item.querySelector('.variable-type').value; const variableData = { name: varName.replace(/\s+/g, '_'), type: varType }; if (varType === 'choice') { variableData.options = item.querySelector('.variable-options-input').value.split(',').map(s => s.trim()).filter(Boolean); } return variableData; }).filter(Boolean), tags: Array.from(state.tags) };
            if (!isUpdate) { templateData.name = name; }
            const url = isUpdate ? `/api/works/${state.currentWork}/templates/${id}` : `/api/works/${state.currentWork}/templates`;
            const method = isUpdate ? 'PUT' : 'POST';
            await apiCall(url, { method, body: JSON.stringify(templateData) });
            showToast(`Template ${isUpdate ? 'updated' : 'saved'}!`);
            await loadTemplatesForWork(state.currentWork);
        });

        // Variable Autocomplete Logic
        const autocompletePopup = getEl('variable-autocomplete-popup');
        templateContentInput.addEventListener('input', () => {
            const text = templateContentInput.value;
            const lastChar = text.slice(-1);
            if (lastChar === '@') {
                const variables = Array.from(variablesList.querySelectorAll('.variable-name')).map(input => input.value.trim().replace(/\s+/g, '_')).filter(Boolean);
                if (variables.length > 0) {
                    autocompletePopup.innerHTML = variables.map(v => `<div class="autocomplete-item" data-variable="${v}">${v}</div>`).join('');
                    autocompletePopup.style.display = 'block';
                }
            } else {
                autocompletePopup.style.display = 'none';
            }
        });
        autocompletePopup.addEventListener('click', e => {
            if (e.target.matches('.autocomplete-item')) {
                const variable = e.target.dataset.variable;
                const currentValue = templateContentInput.value;
                templateContentInput.value = currentValue.slice(0, -1) + `{${variable}}`;
                autocompletePopup.style.display = 'none';
                templateContentInput.focus();
            }
        });
        document.addEventListener('click', (e) => {
            if (!templateContentInput.contains(e.target) && !autocompletePopup.contains(e.target)) {
                autocompletePopup.style.display = 'none';
            }
        });

        // Generator View
        variableInputForm.addEventListener('input', updateFinalPrompt);
        enhanceBtn.addEventListener('click', async () => {
            const prompt = finalPromptOutput.value;
            if (!prompt) return;
            enhanceBtn.disabled = true;
            enhanceBtn.textContent = 'Enhancing...';
            getEl('enhanced-prompt-container').style.display = 'none';
            try {
                const result = await apiCall('/api/enhance', { method: 'POST', body: JSON.stringify({ prompt }) });
                getEl('enhanced-prompt-output').value = result.enhanced_prompt;
                getEl('enhanced-prompt-container').style.display = 'block';
            } catch (error) {
                showToast('Failed to enhance prompt. Check API Key.', true);
            } finally {
                enhanceBtn.disabled = false;
                enhanceBtn.innerHTML = 'Enhance with AI';
            }
        });

        runBtn.addEventListener('click', async () => {
            const enhancedPrompt = getEl('enhanced-prompt-output').value;
            const finalPrompt = finalPromptOutput.value;
            const promptToRun = getEl('enhanced-prompt-container').style.display === 'block' && enhancedPrompt ? enhancedPrompt : finalPrompt;
            if (!promptToRun) return;

            runBtn.disabled = true;
            runBtn.textContent = 'Running...';
            getEl('run-response-container').style.display = 'none';
            try {
                const result = await apiCall('/api/run', { method: 'POST', body: JSON.stringify({ prompt: promptToRun }) });
                getEl('run-response-output').innerHTML = marked.parse(result.response);
                getEl('run-response-container').style.display = 'block';
            } catch (error) {
                showToast('Failed to run prompt. Check API Key.', true);
            } finally {
                runBtn.disabled = false;
                runBtn.textContent = 'Run Prompt';
            }
        });

        downloadTemplateBtn.addEventListener('click', () => {
            const template = state.templates.find(t => t.id === state.currentTemplateId);
            if (!template) return;
            const blob = new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a'); a.href = url; a.download = `${template.id}.json`;
            document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
        });

        // Workflow Editor Drag and Drop
        workflowTemplateLibraryList.addEventListener('dragstart', e => { const templateItem = e.target.closest('.workflow-library-item'); if (templateItem) { e.dataTransfer.setData('text/plain', templateItem.dataset.templateId); } });
        workflowCanvas.addEventListener('dragover', e => e.preventDefault());
        workflowCanvas.addEventListener('drop', e => { e.preventDefault(); const templateId = e.dataTransfer.getData('text/plain'); const template = state.allTemplatesForLibrary.find(t => t.id === templateId); if (!template) return; const canvasRect = workflowCanvas.getBoundingClientRect(); const newNode = { id: `node_${Date.now()}`, templateId, position: { x: e.clientX - canvasRect.left, y: e.clientY - canvasRect.top } }; state.workflowNodes.push(newNode); renderNodeOnCanvas(newNode); });
        workflowCanvas.addEventListener('mousedown', e => { const nodeEl = e.target.closest('.workflow-node'); if (nodeEl) { nodeEl.classList.add('dragging'); state.draggingNode = { element: nodeEl, offsetX: e.clientX - nodeEl.getBoundingClientRect().left, offsetY: e.clientY - nodeEl.getBoundingClientRect().top }; } });
        document.addEventListener('mousemove', e => { if (!state.draggingNode.element) return; const { element, offsetX, offsetY } = state.draggingNode; const canvasRect = workflowCanvas.getBoundingClientRect(); let x = e.clientX - canvasRect.left - offsetX; let y = e.clientY - canvasRect.top - offsetY; x = Math.max(0, Math.min(x, canvasRect.width - element.offsetWidth)); y = Math.max(0, Math.min(y, canvasRect.height - element.offsetHeight)); element.style.left = `${x}px`; element.style.top = `${y}px`; });
        document.addEventListener('mouseup', () => { if (!state.draggingNode.element) return; const { element } = state.draggingNode; element.classList.remove('dragging'); const nodeState = state.workflowNodes.find(n => n.id === element.dataset.nodeId); if (nodeState) { nodeState.position = { x: parseInt(element.style.left, 10), y: parseInt(element.style.top, 10) }; } state.draggingNode.element = null; });
        saveWorkflowBtn.addEventListener('click', async () => { if (!state.currentWorkflow) return; await apiCall(`/api/workflows/${state.currentWorkflow}`, { method: 'PUT', body: JSON.stringify({ name: workflowTitleDisplay.textContent, nodes: state.workflowNodes, connections: [] }) }); showToast("Workflow saved!"); });

        await loadInitialData();
        showView('welcome-view');
    }

    init();
});