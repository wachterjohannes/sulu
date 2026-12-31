import StripHtmlBlockPreviewTransformer from '../../blockPreviewTransformers/StripHtmlBlockPreviewTransformer';

test('Return JSX for simple string', () => {
    const stripHtmlBlockPreviewTransformer = new StripHtmlBlockPreviewTransformer();
    expect(stripHtmlBlockPreviewTransformer.transform('<strong>Test</strong>')).toMatchSnapshot();
});

test('Return truncated JSX for long string', () => {
    const stripHtmlBlockPreviewTransformer = new StripHtmlBlockPreviewTransformer();
    expect(stripHtmlBlockPreviewTransformer.transform('<strong>' + 'c'.repeat(1000) + '</strong>')).toMatchSnapshot();
});

test('Return null for everything expect a string', () => {
    const stripHtmlBlockPreviewTransformer = new StripHtmlBlockPreviewTransformer();
    expect(stripHtmlBlockPreviewTransformer.transform({})).toMatchSnapshot();
});

test('Return the texts of headings and lists without their formatting', () => {
    const stripHtmlBlockPreviewTransformer = new StripHtmlBlockPreviewTransformer();
    const element: any = stripHtmlBlockPreviewTransformer.transform('<h2>Title</h2><ul><li>One</li><li>Two</li></ul>');
    expect(element.props.children).toEqual('Title\nOne\nTwo\n');
});
