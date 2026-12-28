#import <AppKit/AppKit.h>
#import <WebKit/WebKit.h>

// Offscreen, nonpersistent WebKit smoke test. No browser profile or HTTP server.
static WKWebView *page;
static NSWindow *host;
static NSURL *outDir;
static NSString *scenario;

static void finish(int status) {
    fflush(stdout);
    exit(status);
}

static void shot(NSString *name, void (^next)(void)) {
    [page takeSnapshotWithConfiguration:nil completionHandler:^(NSImage *image, NSError *error) {
        if (error || !image) {
            NSLog(@"WebKit snapshot error: %@", error);
            finish(1);
        }
        NSBitmapImageRep *rep = [[NSBitmapImageRep alloc] initWithData:image.TIFFRepresentation];
        NSData *png = [rep representationUsingType:NSBitmapImageFileTypePNG properties:@{}];
        NSURL *file = [outDir URLByAppendingPathComponent:[name stringByAppendingString:@".png"]];
        if (![png writeToURL:file options:0 error:&error]) {
            NSLog(@"Output error: %@", error);
            finish(1);
        }
        printf("Captured %s\n", file.path.UTF8String);
        next();
    }];
}

static void evaluate(NSString *js, void (^next)(id)) {
    [page evaluateJavaScript:js completionHandler:^(id value, NSError *error) {
        if (error) {
            NSLog(@"JS error: %@", error);
            finish(1);
        }
        if (value) printf("%s\n", [[value description] UTF8String]);
        next(value);
    }];
}

static void after(double delay, void (^next)(void)) {
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(delay * NSEC_PER_SEC)), dispatch_get_main_queue(), next);
}

static void runStep(NSArray *steps, NSUInteger index) {
    if (index == steps.count) {
        evaluate(@"if(!healthy()||scene.getContext('webgl2').isContextLost())throw Error('Unhealthy final frame: '+errors);"
                  "if(performance.getEntriesByType('resource').some(r=>/^https?:/.test(r.name)))throw Error('Remote resource loaded')",
                 ^(id value) { finish(0); });
        return;
    }
    NSDictionary *step = steps[index];
    evaluate(step[@"js"] ?: @"void 0", ^(id value) {
        after([step[@"wait"] doubleValue], ^{
            evaluate(step[@"check"] ?: @"void 0", ^(id ok) {
                if (step[@"check"] && ![ok boolValue]) {
                    NSLog(@"Failed check: %@", step[@"check"]);
                    finish(1);
                }
                if (step[@"shot"]) shot(step[@"shot"], ^{ runStep(steps, index+1); });
                else runStep(steps, index+1);
            });
        });
    });
}

@interface Observer : NSObject <WKNavigationDelegate>
@end
@implementation Observer
- (void)webView:(WKWebView *)web didFinishNavigation:(WKNavigation *)navigation {
    after(1.6, ^{
        evaluate(@"(()=>{const l=document.getElementById('loading'); if(!l.hidden||errors.length)throw Error(l.innerText+' '+errors);return innerWidth+'x'+innerHeight+' WebGL ready';})()", ^(id value) {
            if (!scenario) { shot(@"pilot", ^{ finish(0); }); return; }
            NSError *error = nil;
            NSArray *steps = [NSJSONSerialization JSONObjectWithData:[NSData dataWithContentsOfFile:scenario] options:0 error:&error];
            if (!steps || error) { NSLog(@"Scenario error: %@", error); finish(1); }
            runStep(steps, 0);
        });
    });
}
- (void)webView:(WKWebView *)web didFailProvisionalNavigation:(WKNavigation *)navigation withError:(NSError *)error {
    NSLog(@"Navigation failed: %@", error);
    finish(1);
}
@end

int main(int argc, const char **argv) {
    @autoreleasepool {
        if (argc < 4) return 2;
        NSString *edition = argc > 5 ? @(argv[5]) : @"index";
        NSDictionary *pages = @{@"index": @"index.html", @"portable": @"ImmuneSimulator.html", @"legacy": @"Lumen.html"};
        if (!pages[edition]) return 2;
        [NSApplication sharedApplication];
        [NSApp setActivationPolicy:NSApplicationActivationPolicyProhibited];
        outDir = [NSURL fileURLWithPath:@(argv[1]) isDirectory:YES];
        NSURL *root = outDir.URLByDeletingLastPathComponent;
        if (argc > 4 && strcmp(argv[4], "-")) scenario = @(argv[4]);
        NSRect rect = NSMakeRect(0, 0, atoi(argv[2]), atoi(argv[3]));
        WKWebViewConfiguration *config = [WKWebViewConfiguration new];
        config.websiteDataStore = [WKWebsiteDataStore nonPersistentDataStore];
        // Offscreen frames and HUD deadlines must share the same synthetic clock.
        NSString *driver = @"window.errors=[]; window.addEventListener('error',e=>errors.push(e.message));"
          "window.addEventListener('unhandledrejection',e=>errors.push(String(e.reason)));"
          "document.addEventListener('securitypolicyviolation',e=>errors.push('CSP: '+e.violatedDirective));"
          "const reportError=console.error;console.error=(...args)=>{errors.push(args.join(' '));reportError(...args)};"
          "Object.defineProperty(document,'hidden',{value:false});"
          "let nextFrame,stamp=1;Object.defineProperty(performance,'now',{value:()=>stamp});"
          "window.requestAnimationFrame=cb=>{nextFrame=cb;return 1};"
          "window.tick=(n=1,ms=100)=>{while(n--)nextFrame(stamp+=ms)};"
          "window.until=(test,n=500)=>{while(!test()&&n-->0)tick(1,120);if(!test())throw Error('Not reached: '+test+' at '+goalTitle.textContent+' '+errors)};"
          "window.healthy=()=>!errors.length&&!document.getElementById('scene').getContext('webgl2').getError();"
          "window.clickId=id=>document.getElementById(id).click();"
          "window.key=(code,down=true)=>document.body.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true}));"
          "window.pick=(name,id)=>document.querySelector('[data-'+name+'=\"'+id+'\"]').click();"
          "window.finishFx=()=>document.getAnimations().forEach(a=>{if(a.effect.getTiming().iterations===1)a.finish()});"
          "window.scenario=(id,entry)=>{clickId('browse');pick('case',id);if(entry)pick('entry',entry);clickId('startCase');tick(2);finishFx()};"
          "window.approach=()=>{if(document.getElementById('use').hidden)key('KeyF');"
          "for(let i=0;i<140&&document.getElementById('use').hidden;i++)tick();"
          "if(document.getElementById('use').hidden)throw Error('Unreachable '+document.getElementById('targetName').textContent)};"
          "window.addEventListener('load',()=>{tick();document.getAnimations().forEach(a=>{if(a.effect.getTiming().iterations===1)a.finish()})})";
        WKUserScript *diagnostic = [[WKUserScript alloc] initWithSource:driver injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES];
        [config.userContentController addUserScript:diagnostic];
        host = [[NSWindow alloc] initWithContentRect:rect styleMask:NSWindowStyleMaskBorderless backing:NSBackingStoreBuffered defer:NO];
        [host setFrameOrigin:NSMakePoint(-6000, -6000)];
        host.ignoresMouseEvents = YES;
        page = [[WKWebView alloc] initWithFrame:rect configuration:config];
        static Observer *observer;
        observer = [Observer new];
        page.navigationDelegate = observer;
        host.contentView = page;
        [host orderFrontRegardless];
        NSURL *file = [root URLByAppendingPathComponent:pages[edition]];
        NSURLComponents *url = [NSURLComponents componentsWithURL:file resolvingAgainstBaseURL:NO];
        if (argc > 6) url.fragment = @(argv[6]);
        [page loadFileURL:url.URL allowingReadAccessToURL:[edition isEqual:@"index"] ? root : file];
        after(110, ^{ NSLog(@"WebKit timed out"); finish(1); });
        [NSApp run];
    }
}
