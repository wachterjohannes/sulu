/** @jest-environment ./tests/js/viennaEnvironment.js */
import React from 'react';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DatePicker from '../DatePicker';

const getMinDate = () => new Date(2017, 3, 15, 8, 0);

beforeEach(() => {
    const constantDate = new Date(Date.UTC(2017, 3, 15, 6, 32, 20));
    (Date as any).now = jest.fn().mockReturnValue(constantDate);
});

test('DatePicker should render', () => {
    const onChange = jest.fn();
    const {baseElement} = render(<DatePicker className="date-picker" onChange={onChange} value={undefined} />);

    expect(baseElement).toMatchSnapshot();
});

test('DatePicker should render date picker with time picker', () => {
    const onChange = jest.fn();
    const options = {
        timeFormat: true,
    };
    const {baseElement} = render(<DatePicker onChange={onChange} options={options} value={null} />);

    expect(baseElement).toMatchSnapshot();
});

test('DatePicker should render null value as empty string', () => {
    const onChange = jest.fn();
    const {container} = render(<DatePicker onChange={onChange} value={null} />);

    expect(container).toMatchSnapshot();
});

test('DatePicker should render date format only with month', () => {
    const onChange = jest.fn();
    const options = {
        dateFormat: 'MMMM',
    };
    const {container} = render(<DatePicker onChange={onChange} options={options} value={null} />);

    expect(container).toMatchSnapshot();
});

test('DatePicker should render date format only with year', () => {
    const onChange = jest.fn();
    const options = {
        dateFormat: 'YYYY',
    };
    const {container} = render(<DatePicker onChange={onChange} options={options} value={null} />);

    expect(container).toMatchSnapshot();
});

test('DatePicker should render error', () => {
    const onChange = jest.fn();
    const {container} = render(<DatePicker onChange={onChange} valid={false} value={null} />);

    expect(container).toMatchSnapshot();
});

test('DatePicker should show disabled Input when disabled', () => {
    const onChange = jest.fn();
    const value = new Date('2017-05-23');
    render(<DatePicker disabled={true} onChange={onChange} value={value} />);

    const input = screen.getByDisplayValue('05/23/2017');
    expect(input).toBeDisabled();
});

test('DatePicker should pass input to inputRef prop', () => {
    const inputRefSpy = jest.fn();
    const value = new Date('2017-05-23');
    render(<DatePicker disabled={true} inputRef={inputRefSpy} onChange={jest.fn()} value={value} />);

    const input = screen.getByDisplayValue('05/23/2017');
    expect(inputRefSpy).toHaveBeenCalledWith(input);
});

test('DatePicker should open overlay on icon-click', async() => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const {baseElement} = render(<DatePicker onChange={onChange} value={undefined} />);

    const overlay = baseElement.querySelector('.rdt');
    expect(overlay).toBeInTheDocument();
    expect(overlay).not.toHaveClass('rdtOpen');

    const icon = screen.getByLabelText('su-calendar');
    await user.click(icon);

    expect(overlay).toHaveClass('rdtOpen');
});

test('DatePicker should not open overlay on icon-click when disabled', async() => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const {baseElement} = render(<DatePicker disabled={true} onChange={onChange} value={undefined} />);

    const overlay = baseElement.querySelector('.rdt');
    expect(overlay).toBeInTheDocument();
    expect(overlay).not.toHaveClass('rdtOpen');

    const icon = screen.getByLabelText('su-calendar');
    await user.click(icon);

    expect(overlay).not.toHaveClass('rdtOpen');
});

test('DatePicker should render with placeholder', () => {
    const onChange = jest.fn();
    render(<DatePicker onChange={onChange} placeholder="My placeholder" value={null} />);

    const input = screen.getByPlaceholderText('My placeholder');
    expect(input).toBeInTheDocument();
});

test('DatePicker should render with value', () => {
    const onChange = jest.fn();
    const value = new Date('2017-05-23');
    render(<DatePicker onChange={onChange} value={value} />);

    const input = screen.getByDisplayValue('05/23/2017');
    expect(input).toBeInTheDocument();
});

test('DatePicker should try to guess incomplete value using format on blur.', async() => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const options = {
        dateFormat: false,
        timeFormat: 'HH:mm',
    };
    render(<DatePicker onChange={onChange} options={options} placeholder="My placeholder" value={null} />);

    const input = screen.getByPlaceholderText('My placeholder');
    await user.type(input, '9');
    await user.tab(); // tab away from input

    expect(onChange).toHaveBeenCalledWith(expect.any(Date));
    const newValue = onChange.mock.calls[0][0];

    expect(newValue && newValue.getHours()).toBe(9);
    expect(newValue && newValue.getMinutes()).toBe(0);
});

test('DatePicker should render error when invalid value is set', async() => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const options = {
        dateFormat: 'YYYY',
    };
    render(<DatePicker onChange={onChange} options={options} placeholder="My placeholder" value={null} />);

    // check if showError is set correctly
    const input = screen.getByPlaceholderText('My placeholder');
    await user.type(input, 'xxx');
    await user.tab(); // tab away from input

    expect(input.parentElement).toHaveClass('error');

    // now add a valid value
    await user.clear(input);
    await user.type(input, '2018');
    await user.tab(); // tab away from input

    expect(input.parentElement).not.toHaveClass('error');
});

test('DatePicker should disable the days before the minimum date in the calendar', async() => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const {baseElement} = render(<DatePicker getMinDate={getMinDate} onChange={onChange} value={undefined} />);

    await user.click(screen.getByLabelText('su-calendar'));

    const days = Array.from(baseElement.querySelectorAll('.rdtDay:not(.rdtOld):not(.rdtNew)'));
    const dayElement = (day: number) => days.find((element) => element.textContent === String(day));

    expect(dayElement(14)).toHaveClass('rdtDisabled');
    expect(dayElement(15)).not.toHaveClass('rdtDisabled');
    expect(dayElement(16)).not.toHaveClass('rdtDisabled');
});

test('DatePicker should render error when a date before the minimum date is typed', async() => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const options = {
        dateFormat: 'YYYY-MM-DD',
    };
    render(
        <DatePicker
            getMinDate={getMinDate}
            onChange={onChange}
            options={options}
            placeholder="My placeholder"
            value={null}
        />
    );

    const input = screen.getByPlaceholderText('My placeholder');
    await user.type(input, '2017-04-14');
    await user.tab();

    expect(input.parentElement).toHaveClass('error');

    await user.clear(input);
    await user.type(input, '2017-04-15');
    await user.tab();

    expect(input.parentElement).not.toHaveClass('error');
});

test('DatePicker should compare the time with the minimum date when a time format is set', async() => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const options = {
        dateFormat: 'YYYY-MM-DD',
        timeFormat: 'HH:mm',
    };
    render(
        <DatePicker
            getMinDate={getMinDate}
            onChange={onChange}
            options={options}
            placeholder="My placeholder"
            value={null}
        />
    );

    const input = screen.getByPlaceholderText('My placeholder');
    await user.type(input, '2017-04-15 07:59');
    await user.tab();

    expect(input.parentElement).toHaveClass('error');

    await user.clear(input);
    await user.type(input, '2017-04-15 08:00');
    await user.tab();

    expect(input.parentElement).not.toHaveClass('error');
});

test('DatePicker should set class correctly when overlay was opened/closed', async() => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const {baseElement} = render(<DatePicker onChange={onChange} placeholder="My placeholder" value={null} />);

    // overlay should be closed
    const overlay = baseElement.querySelector('.rdt');
    expect(overlay).toBeInTheDocument();
    expect(overlay).not.toHaveClass('rdtOpen');

    // open dialog and check if class is set
    const icon = screen.getByLabelText('su-calendar');
    await user.click(icon);
    expect(overlay).toHaveClass('rdtOpen');

    // choose a date and check if class was removed again
    const dateCell = screen.getAllByText('26');
    await user.click(dateCell[0]);
    expect(overlay).not.toHaveClass('rdtOpen');

    // check if value is in input
    const input = screen.getByPlaceholderText('My placeholder');
    expect(input).toHaveValue('03/26/2017');
});

test('An extension should be able to override a method', () => {
    const ExtendedDatePicker = class extends (DatePicker as any) {
        getDateFormat = () => 'DD-MM-YYYY';
    } as unknown as typeof DatePicker;

    render(<ExtendedDatePicker onChange={jest.fn()} value={new Date(2017, 4, 23)} />);

    expect(screen.getByDisplayValue('23-05-2017')).toBeInTheDocument();
});

test('An override of handleDatepickerChange should receive a date with the common methods of moment', async() => {
    const user = userEvent.setup();
    const changeSpy = jest.fn();
    const ExtendedDatePicker = class extends (DatePicker as any) {
        handleDatepickerChange = changeSpy;
    } as unknown as typeof DatePicker;

    render(<ExtendedDatePicker onChange={jest.fn()} value={new Date(2017, 4, 23)} />);
    await user.click(screen.getByText('17'));

    const date = changeSpy.mock.calls[0][0];
    expect(date.isValid()).toBe(true);
    expect(date.toDate()).toEqual(new Date(2017, 4, 17));
    expect(date.format('DD.MM.YYYY')).toBe('17.05.2017');
    expect(date.format()).toMatch(/^2017-05-17T00:00:00[+-]\d\d:\d\d$/);
    expect(new Date(date.format())).toEqual(new Date(2017, 4, 17));
    expect(date.clone()).not.toBe(date);
    expect(date.clone().toDate()).toEqual(new Date(2017, 4, 17));
});

test('DatePicker should navigate through the views and choose a date', async() => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<DatePicker onChange={onChange} options={{timeFormat: true}} value={new Date(2020, 0, 31, 23, 59)} />);

    await user.click(screen.getByText('January 2020'));
    await user.click(screen.getByText('2020'));
    expect(screen.getByText('2020-2029')).toBeInTheDocument();
    await user.click(screen.getByText('2021'));
    await user.click(screen.getByText('Feb'));
    expect(screen.getByText('February 2021')).toBeInTheDocument();
    await user.click(screen.getByText('›'));
    await user.click(screen.getByText('17'));

    expect(onChange).toHaveBeenLastCalledWith(new Date(2021, 2, 17, 23, 59));
});

test('DatePicker should change the time when the button is released', async() => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<DatePicker onChange={onChange} options={{timeFormat: 'HH:mm'}} value={new Date(2020, 0, 31, 23, 59)} />);

    await user.click(screen.getByText('23:59'));
    const [increaseHours, increaseMinutes] = screen.getAllByText('▲');
    await user.pointer({keys: '[MouseLeft>]', target: increaseMinutes});
    expect(screen.getByText('00')).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    await user.pointer({keys: '[/MouseLeft]'});
    expect(onChange).toHaveBeenLastCalledWith(new Date(2020, 0, 31, 23, 0));

    await user.click(increaseHours);
    expect(onChange).toHaveBeenLastCalledWith(new Date(2020, 0, 31, 0, 59));
});

test.each([
    ['11:59 PM', '11:59 PM', 23],
    ['11:59 pm', '11:59 PM', 23],
    ['11:59 p.m.', '11:59 PM', 23],
    ['11:59 AM', '11:59 AM', 11],
])('DatePicker should not duplicate characters when typing "%s"', async(text, expectedText, expectedHours) => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const options = {dateFormat: false, timeFormat: 'h:mm A'};
    render(<DatePicker onChange={onChange} options={options} placeholder="My placeholder" value={undefined} />);

    const input = screen.getByPlaceholderText('My placeholder');
    await user.type(input, text);

    expect(input).toHaveValue(expectedText);
    expect(onChange.mock.calls[onChange.mock.calls.length - 1][0].getHours()).toBe(expectedHours);
});

test('DatePicker should complete "P" to "PM" on blur', async() => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const options = {dateFormat: false, timeFormat: 'h:mm A'};
    render(<DatePicker onChange={onChange} options={options} placeholder="My placeholder" value={undefined} />);

    const input = screen.getByPlaceholderText('My placeholder');
    await user.type(input, '11:59 P');
    expect(input).toHaveValue('11:59 P');
    expect(onChange).not.toHaveBeenCalled();

    await user.tab();
    expect(input).toHaveValue('11:59 PM');
    expect(onChange.mock.calls[0][0].getHours()).toBe(23);
});

test('DatePicker should allow to change an existing value from "PM" to "AM"', async() => {
    const user = userEvent.setup();
    const Field = () => {
        const [value, setValue] = React.useState<Date | null | undefined>(new Date(Date.UTC(2020, 1, 1, 22, 59)));

        return (
            <DatePicker
                onChange={setValue}
                options={{dateFormat: false, timeFormat: 'h:mm A'}}
                placeholder="My placeholder"
                value={value}
            />
        );
    };
    render(<Field />);

    const input = screen.getByPlaceholderText('My placeholder');
    expect(input).toHaveValue('11:59 PM');

    await user.type(input, '{Backspace}{Backspace}');
    expect(input).toHaveValue('11:59 ');

    await user.type(input, 'AM');
    await user.tab();
    expect(input).toHaveValue('11:59 AM');

    // the same value is entered again
    await user.type(input, '{Backspace}');
    expect(input).toHaveValue('11:59 A');
    await user.tab();
    expect(input).toHaveValue('11:59 AM');
});

test('DatePicker should disable the months and years which end before the minimum date', async() => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    const {baseElement} = render(<DatePicker getMinDate={getMinDate} onChange={onChange} value={undefined} />);
    const getDisabled = (selector: string) => Array.from(baseElement.querySelectorAll(selector + '.rdtDisabled'))
        .map((element) => element.textContent);

    await user.click(screen.getByLabelText('su-calendar'));
    await user.click(screen.getByText('April 2017'));
    expect(getDisabled('.rdtMonth')).toEqual(['Jan', 'Feb', 'Mar']);

    await user.click(screen.getByText('Mar'));
    expect(screen.getByText('2017')).toHaveClass('rdtSwitch');

    await user.click(screen.getByText('2017'));
    expect(getDisabled('.rdtYear')).toEqual(['2009', '2010', '2011', '2012', '2013', '2014', '2015', '2016']);
    expect(onChange).not.toHaveBeenCalled();
});

test('A subclass can override which days of the calendar are valid', async() => {
    class ExtendedDatePicker extends (DatePicker as any) {
        isValidDate = (date: Date) => date.getDate() === 20;
    }
    const Component = ExtendedDatePicker as unknown as typeof DatePicker;
    const user = userEvent.setup();
    const {baseElement} = render(<Component onChange={jest.fn()} value={undefined} />);

    await user.click(screen.getByLabelText('su-calendar'));

    const validDays = Array.from(baseElement.querySelectorAll('.rdtDay:not(.rdtDisabled)'));
    expect(validDays.map((element) => element.textContent)).toEqual(['20']);
});
