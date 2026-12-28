#import <AppKit/AppKit.h>
#import <ImageIO/ImageIO.h>

// Regenerate the guide's JPEGs from the WebKit runs without changing the captures.
int main(int argc, const char **argv) {
    @autoreleasepool {
        if (argc != 2) return 2;
        NSURL *root = [NSURL fileURLWithPath:@(argv[1]) isDirectory:YES];
        NSDictionary *aliases = @{
            @"map": @"circulation", @"cutaway": @"god", @"pvs": @"bbb-sleeve",
            @"arrival": @"recruit-arrival", @"signals": @"reply",
            @"infected": @"infected-contact", @"portrait": @"mobile-patrol",
            @"node": @"helper-zone", @"antigen-capture": @"b-capture",
            @"linked-help": @"linked-recognition", @"fates": @"node-recall",
            @"memory": @"memory-pair", @"surface": @"cd4-surface",
            @"proteins": @"cd4-close", @"node-portrait": @"mobile-node",
            @"memory-portrait": @"mobile-recall", @"nk": @"nk-check",
            @"allergy": @"mast-release", @"eosinophil": @"eosinophil",
            @"regulation": @"regulation", @"homing": @"hev-exit",
            @"sinus": @"sinus-capture", @"handoff": @"antigen-handoff",
            @"wound": @"wound-acute", @"matrix": @"wound-repair",
            @"interferon": @"ifn-wave", @"priming": @"cross-priming",
            @"checkpoint": @"checkpoint-synapse", @"blockade": @"checkpoint-kill"
        };
        NSArray *images = @[@"aorta", @"map", @"microcirculation", @"pulmonary-branch",
            @"bbb-capillary", @"bbb-venule", @"pvs", @"neural", @"venule", @"tissue",
            @"cutaway", @"pericyte-scan", @"call", @"recruit", @"arrival", @"signals", @"synapse",
            @"infected", @"spare", @"tumor-in-blood", @"bystander-injury", @"portrait",
            @"node", @"antigen-capture", @"linked-help", @"fates", @"memory",
            @"surface", @"proteins", @"node-portrait", @"memory-portrait",
            @"nk", @"allergy", @"eosinophil", @"regulation", @"thymus",
            @"homing", @"sinus", @"handoff", @"wound", @"matrix",
            @"interferon", @"priming", @"checkpoint", @"blockade",
            @"node-map", @"lymph-ride", @"dc-license", @"contact-marker",
            @"thymus-map", @"cortex-selection", @"graduate-priming", @"red-pulp",
            @"airway-lining", @"goblet-surface", @"mucins", @"platelet-release",
            @"blood-labels", @"mait-contact", @"ilc2-reply", @"nk-coat",
            @"destinations", @"rejoin", @"while-away", @"graduate-route",
            @"response-airway", @"response-lymph", @"response-priming", @"response-aorta",
            @"response-timeline", @"response-target", @"response-memory",
            @"bacterial-library", @"bacterial-coat", @"bacterial-uptake", @"wound-cleanup"];
        for (NSString *name in images) @autoreleasepool {
            NSString *file = [NSString stringWithFormat:@"checks/%@.png", aliases[name] ?: name];
            NSURL *src = [root URLByAppendingPathComponent:file];
            NSURL *dst = [root URLByAppendingPathComponent:[NSString stringWithFormat:@"previews/%@.jpg", name]];
            CGImageSourceRef source = CGImageSourceCreateWithURL((__bridge CFURLRef)src, NULL);
            if (!source) { NSLog(@"Missing capture: %@", file); return 1; }
            NSDictionary *options = @{
                (__bridge NSString *)kCGImageSourceCreateThumbnailFromImageAlways: @YES,
                (__bridge NSString *)kCGImageSourceThumbnailMaxPixelSize: [name isEqual:@"portrait"] ? @1360 : @1600
            };
            CGImageRef image = CGImageSourceCreateThumbnailAtIndex(source, 0, (__bridge CFDictionaryRef)options);
            CFRelease(source);
            if (!image) { NSLog(@"Invalid capture: %@", file); return 1; }
            NSBitmapImageRep *rep = [[NSBitmapImageRep alloc] initWithCGImage:image];
            CGImageRelease(image);
            NSData *data = [rep representationUsingType:NSBitmapImageFileTypeJPEG properties:@{NSImageCompressionFactor: @0.88}];
            NSError *error = nil;
            if (![data writeToURL:dst options:0 error:&error]) { NSLog(@"%@ failed: %@", name, error); return 1; }
            printf("%s: %lu bytes\n", name.UTF8String, (unsigned long)data.length);
        }
    }
    return 0;
}
