/**
 * PDF.js 3.11.174 自定义批注实现
 * 通过PDFViewerApplication API操作PDF
 */
class PDFAnnotationManager {
    constructor() {
        this.currentTool = null;
        this.annotations = new Map(); // pageNumber -> annotations[]
        this.isDrawing = false;
        this.startPoint = null;
        this.currentAnnotation = null;
        
        // 等待PDFViewer初始化完成
        this.waitForPDFViewer();
    }

    /**
     * 等待PDFViewerApplication就绪
     */
    waitForPDFViewer() {
        if (typeof PDFViewerApplication !== 'undefined' && 
            PDFViewerApplication.initialized) {
            this.init();
        } else {
            // 监听viewer加载完成事件
            document.addEventListener('webviewerloaded', () => {
                this.init();
            });
            // 备用方案：轮询检查
            setTimeout(() => this.waitForPDFViewer(), 100);
        }
    }

    /**
     * 初始化批注系统
     */
    init() {
        console.log('PDFViewer已就绪，初始化批注系统');
        
        // 获取关键对象
        this.pdfViewer = PDFViewerApplication.pdfViewer;
        this.eventBus = PDFViewerApplication.eventBus;
        this.pdfDocument = null; // 将在文档加载后获取
        
        // 检查是否有存储的批注数据
        if (window.annotationData) {
            console.log('发现存储的批注数据，准备加载');
            this.loadStoredAnnotations();
        }
        
        // 监听文档加载事件
        this.eventBus.on('documentloaded', (evt) => {
            this.pdfDocument = PDFViewerApplication.pdfDocument;
            console.log('文档已加载，总页数:', this.pdfDocument.numPages);
            this.setupAnnotationLayers();
            // 文档加载后再次检查是否有存储的批注数据
            this.loadStoredAnnotations();
        });

        // 监听页面渲染完成事件
        this.eventBus.on('pagerendered', (evt) => {
            this.onPageRendered(evt);
        });

        // 设置UI事件
        this.setupToolbar();
        
        // 监听缩放变化，同步更新批注位置
        this.eventBus.on('scalechanged', () => {
            this.updateAnnotationPositions();
        });
    }

    /**
     * 加载存储的批注数据
     */
    loadStoredAnnotations() {
        if (window.annotationData) {
            console.log('加载存储的批注数据:', window.annotationData);
            // 转换批注数据格式
            const formattedAnnotations = {
                annotations: []
            };
            
            // 按页面分组批注
            const annotationsByPage = {};
            window.annotationData.forEach(annotation => {
                const pageNumber = annotation.pageIndex + 1; // 转换为从1开始的页码
                if (!annotationsByPage[pageNumber]) {
                    annotationsByPage[pageNumber] = [];
                }
                // 转换为PDFAnnotationManager期望的格式
                const formattedAnnotation = {
                    id: annotation.id,
                    type: 'ink', // 假设所有批注都是墨迹类型
                    page: pageNumber,
                    x: 0, // 暂时设置为0，因为我们需要根据paths计算实际位置
                    y: 0,
                    width: 0,
                    height: 0,
                    content: '',
                    color: annotation.color,
                    paths: annotation.paths, // 传递paths数据
                    thickness: annotation.thickness // 传递线条厚度
                };
                annotationsByPage[pageNumber].push(formattedAnnotation);
            });
            
            // 构建formattedAnnotations对象
            for (const pageNumber in annotationsByPage) {
                formattedAnnotations.annotations.push({
                    page: parseInt(pageNumber),
                    items: annotationsByPage[pageNumber]
                });
            }
            
            console.log('转换后的批注数据格式:', formattedAnnotations);
            // 调用PDFAnnotationManager的loadAnnotations方法
            this.loadAnnotations(formattedAnnotations);
        } else {
            console.log('没有存储的批注数据');
        }
    }

    /**
     * 为每一页创建批注画布层
     */
    setupAnnotationLayers() {
        const pagesCount = this.pdfDocument.numPages;
        for (let i = 1; i <= pagesCount; i++) {
            this.annotations.set(i, []);
        }
    }

    /**
     * 页面渲染完成时添加批注层
     */
    onPageRendered(evt) {
        const pageNumber = evt.pageNumber;
        const pageDiv = evt.source.div; // 获取页面容器
        
        // 检查是否已添加批注层
        let layer = pageDiv.querySelector('.annotation-layer');
        if (!layer) {
            layer = document.createElement('div');
            layer.className = 'annotation-layer';
            layer.dataset.pageNumber = pageNumber;
            
            // 设置尺寸与页面一致
            const viewport = evt.source.viewport;
            layer.style.width = `${viewport.width}px`;
            layer.style.height = `${viewport.height}px`;
            
            pageDiv.appendChild(layer);
            
            // 添加事件监听
            this.addLayerEvents(layer, pageNumber);
        }
        
        // 恢复该页面的批注
        this.restoreAnnotations(pageNumber, layer);
    }

    /**
     * 为批注层添加事件监听
     */
    addLayerEvents(layer, pageNumber) {
        // 鼠标按下 - 开始绘制
        layer.addEventListener('mousedown', (e) => {
            if (!this.currentTool) return;
            
            this.isDrawing = true;
            const rect = layer.getBoundingClientRect();
            this.startPoint = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            };
            
            // 创建新批注元素
            this.currentAnnotation = this.createAnnotationElement(
                this.currentTool, 
                this.startPoint
            );
            layer.appendChild(this.currentAnnotation);
        });

        // 鼠标移动 - 调整大小
        layer.addEventListener('mousemove', (e) => {
            if (!this.isDrawing || !this.currentAnnotation) return;
            
            const rect = layer.getBoundingClientRect();
            const currentPoint = {
                x: e.clientX - rect.left,
                y: e.clientY - rect.top
            };
            
            this.updateAnnotationSize(this.currentAnnotation, this.startPoint, currentPoint);
        });

        // 鼠标释放 - 完成绘制
        layer.addEventListener('mouseup', (e) => {
            if (!this.isDrawing) return;
            
            this.isDrawing = false;
            
            // 保存批注数据
            const annotationData = this.extractAnnotationData(
                this.currentAnnotation, 
                pageNumber
            );
            this.annotations.get(pageNumber).push(annotationData);
            
            console.log('批注已创建:', annotationData);
            this.currentAnnotation = null;
        });
    }

    /**
     * 创建批注DOM元素
     */
    createAnnotationElement(tool, point) {
        const el = document.createElement('div');
        el.className = 'annotation-item';
        el.style.left = `${point.x}px`;
        el.style.top = `${point.y}px`;
        
        switch(tool) {
            case 'highlight':
                el.style.backgroundColor = 'rgba(255, 255, 0, 0.3)';
                el.style.border = 'none';
                break;
            case 'text':
                el.contentEditable = true;
                el.className = 'annotation-text';
                el.innerText = '双击编辑文本';
                el.style.minWidth = '100px';
                el.style.minHeight = '20px';
                break;
            case 'rectangle':
                el.style.border = '2px solid red';
                el.style.backgroundColor = 'transparent';
                break;
        }
        
        return el;
    }

    /**
     * 更新批注元素大小
     */
    updateAnnotationSize(el, start, end) {
        const width = Math.abs(end.x - start.x);
        const height = Math.abs(end.y - start.y);
        const left = Math.min(start.x, end.x);
        const top = Math.min(start.y, end.y);
        
        el.style.width = `${width}px`;
        el.style.height = `${height}px`;
        el.style.left = `${left}px`;
        el.style.top = `${top}px`;
    }

    /**
     * 提取批注数据
     */
    extractAnnotationData(el, pageNumber) {
        const rect = el.getBoundingClientRect();
        const layer = el.parentElement;
        const layerRect = layer.getBoundingClientRect();
        
        // 计算相对于页面的坐标（考虑当前缩放比例）
        const scale = this.pdfViewer.currentScale;
        
        return {
            id: Date.now(),
            type: this.currentTool,
            page: pageNumber,
            // 存储相对于页面原始尺寸的坐标
            x: (parseFloat(el.style.left) / scale),
            y: (parseFloat(el.style.top) / scale),
            width: (parseFloat(el.style.width) / scale),
            height: (parseFloat(el.style.height) / scale),
            content: el.innerText || '',
            color: el.style.borderColor || el.style.backgroundColor
        };
    }

    /**
     * 恢复页面批注
     */
    restoreAnnotations(pageNumber, layer) {
        const pageAnnotations = this.annotations.get(pageNumber) || [];
        const scale = this.pdfViewer.currentScale;
        
        pageAnnotations.forEach(data => {
            if (data.type === 'ink' && data.paths) {
                // 渲染墨迹批注
                this.renderInkAnnotation(data, layer);
            } else {
                // 渲染其他类型的批注
                const el = this.createAnnotationElement(data.type, {
                    x: data.x * scale,
                    y: data.y * scale
                });
                el.style.width = `${data.width * scale}px`;
                el.style.height = `${data.height * scale}px`;
                el.style.left = `${data.x * scale}px`;
                el.style.top = `${data.y * scale}px`;
                if (data.content) el.innerText = data.content;
                
                layer.appendChild(el);
            }
        });
    }

    /**
     * 缩放变化时更新批注位置
     */
    updateAnnotationPositions() {
        this.annotations.forEach((annots, pageNumber) => {
            const pageView = this.pdfViewer.getPageView(pageNumber - 1);
            if (!pageView) return;
            
            const layer = pageView.div.querySelector('.annotation-layer');
            if (layer) {
                // 清空并重新渲染
                layer.innerHTML = '';
                this.restoreAnnotations(pageNumber, layer);
            }
        });
    }

    /**
     * 设置工具栏事件
     */
    setupToolbar() {
        const toolbar = document.getElementById('custom-annotation-toolbar');
        if (!toolbar) {
            console.warn('Custom annotation toolbar not found, skipping toolbar setup');
            return;
        }
        const buttons = toolbar.querySelectorAll('.annotation-btn');
        
        buttons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const tool = e.target.dataset.tool;
                
                if (tool === 'save') {
                    this.saveAnnotations();
                    return;
                }
                
                // 切换工具
                buttons.forEach(b => b.classList.remove('active'));
                if (this.currentTool === tool) {
                    this.currentTool = null; // 取消选择
                } else {
                    this.currentTool = tool;
                    e.target.classList.add('active');
                }
                
                // 激活/禁用批注层
                this.toggleAnnotationLayer(this.currentTool !== null);
            });
        });
    }

    /**
     * 启用/禁用批注层
     */
    toggleAnnotationLayer(enable) {
        const layers = document.querySelectorAll('.annotation-layer');
        layers.forEach(layer => {
            if (enable) {
                layer.classList.add('active');
            } else {
                layer.classList.remove('active');
            }
        });
    }

    /**
     * 保存批注（导出JSON）
     */
    saveAnnotations() {
        const data = {
            document: this.pdfDocument?.fingerprints || 'unknown',
            annotations: Array.from(this.annotations.entries()).map(([page, annots]) => ({
                page,
                items: annots
            }))
        };
        
        const blob = new Blob([JSON.stringify(data, null, 2)], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'annotations.json';
        a.click();
        URL.revokeObjectURL(url);
        
        console.log('批注已保存:', data);
    }

    /**
     * 加载批注（从JSON）
     */
    loadAnnotations(jsonData) {
        try {
            const data = typeof jsonData === 'string' ? JSON.parse(jsonData) : jsonData;
            if (data.annotations) {
                data.annotations.forEach(({page, items}) => {
                    this.annotations.set(page, items);
                });
                // 刷新当前可见页面
                this.updateAnnotationPositions();
            }
        } catch (e) {
            console.error('加载批注失败:', e);
        }
    }

    /**
     * 渲染墨迹批注
     */
    renderInkAnnotation(annotation, layer) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'annotation-ink');
        svg.style.position = 'absolute';
        svg.style.left = '0';
        svg.style.top = '0';
        svg.style.width = '100%';
        svg.style.height = '100%';
        svg.style.pointerEvents = 'none';
        
        // 遍历所有路径
        annotation.paths.forEach(pathData => {
            if (pathData && pathData.length > 1) {
                const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                
                // 构建路径数据
                let d = `M ${pathData[0][0]} ${pathData[0][1]}`;
                for (let i = 1; i < pathData.length; i++) {
                    d += ` L ${pathData[i][0]} ${pathData[i][1]}`;
                }
                
                path.setAttribute('d', d);
                path.setAttribute('stroke', annotation.color || '#ff0000');
                path.setAttribute('stroke-width', annotation.thickness || 1);
                path.setAttribute('fill', 'none');
                
                svg.appendChild(path);
            }
        });
        
        layer.appendChild(svg);
    }
}

// 初始化
const annotationManager = new PDFAnnotationManager();
// 暴露到全局，以便其他脚本可以访问
window.annotationManager = annotationManager;
